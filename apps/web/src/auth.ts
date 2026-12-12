import NextAuth, { type DefaultSession } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import GitHub from "next-auth/providers/github";
import Google from "next-auth/providers/google";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { users } from "@/db/schema";
import {
  claimsAreStale,
  loadSessionClaims,
  OAuthLinkRefusedError,
  resolveOAuthUser,
} from "@/lib/auth-users";
import { getClientIp } from "@/lib/client-ip";
import { verifyPasswordAsync } from "@/lib/password";
import { rateLimit } from "@/lib/rate-limit";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      username: string;
      roles: string[];
      permissions: string[];
    } & DefaultSession["user"];
  }
}

const credentialsSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

const providers = [
  Credentials({
    name: "Email & Password",
    credentials: {
      email: { label: "Email", type: "email" },
      password: { label: "Password", type: "password" },
    },
    async authorize(raw, request) {
      const parsed = credentialsSchema.safeParse(raw);
      if (!parsed.success) return null;

      // Throttle brute force per client IP and per targeted account.
      const email = parsed.data.email.toLowerCase();
      const ip = request instanceof Request ? getClientIp(request.headers) : "unknown";
      const [byIp, byAccount] = await Promise.all([
        rateLimit(`signin:ip:${ip}`, 20, 15 * 60),
        rateLimit(`signin:account:${email}`, 10, 15 * 60),
      ]);
      if (!byIp.allowed || !byAccount.allowed) return null;

      const [user] = await db
        .select()
        .from(users)
        .where(eq(users.email, email))
        .limit(1);

      if (!user || !user.isActive || !user.passwordHash) {
        return null;
      }

      const valid = await verifyPasswordAsync(parsed.data.password, user.passwordHash);
      if (!valid) return null;

      return {
        id: user.id,
        name: user.name,
        email: user.email,
        image: user.image,
      };
    },
  }),
  ...(process.env.AUTH_GITHUB_ID && process.env.AUTH_GITHUB_SECRET
    ? [
        GitHub({
          clientId: process.env.AUTH_GITHUB_ID,
          clientSecret: process.env.AUTH_GITHUB_SECRET,
        }),
      ]
    : []),
  ...(process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET
    ? [
        Google({
          clientId: process.env.AUTH_GOOGLE_ID,
          clientSecret: process.env.AUTH_GOOGLE_SECRET,
        }),
      ]
    : []),
];

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers,
  trustHost: true,
  // Shorter than the 30-day default; claims inside the token are also re-validated
  // against the DB every SESSION_CLAIMS_REFRESH_MS (see jwt callback).
  session: { strategy: "jwt", maxAge: 7 * 24 * 60 * 60 },
  pages: {
    signIn: "/auth/signin",
    error: "/auth/signin",
  },
  callbacks: {
    async signIn({ user, account, profile }) {
      if (!account || account.provider === "credentials") return true;
      try {
        const userId = await resolveOAuthUser({
          provider: account.provider,
          providerAccountId: account.providerAccountId,
          type: account.type,
          email: user.email ?? profile?.email,
          // Google asserts verification explicitly. GitHub's primary email is not
          // guaranteed verified, so it is never trusted for linking existing accounts.
          emailVerified: account.provider === "google" && profile?.email_verified === true,
          name: user.name,
          image: user.image,
          login: typeof profile?.login === "string" ? profile.login : null,
        });
        // Make the jwt callback use the local users.id, not the provider's id.
        user.id = userId;
        return true;
      } catch (err) {
        if (err instanceof OAuthLinkRefusedError) return "/auth/signin?error=OAuthAccountNotLinked";
        throw err;
      }
    },
    async jwt({ token, user }) {
      if (user?.id) {
        token.sub = user.id;
        token.claimsCheckedAt = undefined;
      }
      if (!token.sub) return null;

      if (claimsAreStale(token.claimsCheckedAt)) {
        const claims = await loadSessionClaims(token.sub);
        // Deleted or deactivated users lose their session at the next refresh.
        if (!claims) return null;
        token.username = claims.username;
        token.roles = claims.roles;
        token.permissions = claims.permissions;
        token.claimsCheckedAt = Date.now();
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user && token.sub) {
        session.user.id = token.sub;
        session.user.username = (token.username as string) ?? "member";
        session.user.roles = (token.roles as string[]) ?? ["member"];
        session.user.permissions = (token.permissions as string[]) ?? [];
      }
      return session;
    },
  },
});

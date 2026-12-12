import { auth, signOut } from "@/auth";
import { SiteHeaderClient } from "@/components/layout/SiteHeaderClient";
import { hasAnyRole } from "@/lib/rbac";

export async function SiteHeader() {
  const session = await auth().catch(() => null);
  const isAdminOrMod = hasAnyRole(session?.user?.roles, ["admin", "moderator"]);

  async function handleSignOut() {
    "use server";
    await signOut({ redirectTo: "/" });
  }

  return (
    <SiteHeaderClient
      user={
        session?.user
          ? { name: session.user.name, username: session.user.username }
          : null
      }
      isAdminOrMod={isAdminOrMod}
      signOutAction={handleSignOut}
    />
  );
}

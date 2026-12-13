/**
 * Grant the admin role to an existing account (production has no seeded users).
 *
 *   DATABASE_URL=... pnpm db:promote-admin you@example.com
 *
 * Register the account through the site first. Idempotent; never creates users.
 */
import postgres from "postgres";
import { cleanConnectionUrl, connectionOptions } from "./connection-options";

async function main() {
  const email = process.argv[2]?.trim().toLowerCase();
  const url = process.env.DATABASE_MIGRATION_URL || process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
  if (!email || !url) {
    throw new Error("Usage: DATABASE_URL=... pnpm db:promote-admin <email>");
  }
  const sql = postgres(cleanConnectionUrl(url), connectionOptions(url, { max: 1 }));
  try {
    const [user] = await sql<{ id: string }[]>`SELECT id FROM users WHERE lower(email) = ${email} LIMIT 1`;
    if (!user) throw new Error(`No account with email ${email}; register it on the site first.`);
    const [role] = await sql<{ id: string }[]>`SELECT id FROM roles WHERE slug = 'admin' LIMIT 1`;
    if (!role) throw new Error("Admin role missing; run db:seed first.");
    await sql`INSERT INTO user_roles (user_id, role_id) VALUES (${user.id}, ${role.id}) ON CONFLICT DO NOTHING`;
    console.log(`[promote-admin] ${email} now has the admin role (takes effect within 60 s or on next sign-in).`);
  } finally {
    await sql.end();
  }
}

main().catch((err) => {
  console.error("[promote-admin]", err instanceof Error ? err.message : err);
  process.exit(1);
});

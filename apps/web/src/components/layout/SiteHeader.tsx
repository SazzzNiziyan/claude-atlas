import { signOut } from "@/auth";
import { getSession } from "@/lib/session";
import { SiteHeaderClient } from "@/components/layout/SiteHeaderClient";
import { hasAnyRole } from "@/lib/rbac";

export async function SiteHeader() {
  const session = await getSession();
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

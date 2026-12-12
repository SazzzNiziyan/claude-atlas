import Link from "next/link";
import { BookOpen, Compass, Cpu, Search, Sparkles, UserCheck } from "lucide-react";
import { auth, signOut } from "@/auth";
import { hasAnyRole } from "@/lib/rbac";

const PRIMARY_NAV = [
  { href: "/discover", label: "Discover" },
  { href: "/learn", label: "Learn" },
  { href: "/videos", label: "Video Learning" },
  { href: "/creative-studio", label: "Creative Studio" },
  { href: "/development", label: "Development" },
  { href: "/automation", label: "Automation" },
  { href: "/mastery", label: "Mastery" },
  { href: "/marketplace", label: "Marketplace" },
  { href: "/community", label: "Community" },
  { href: "/assistant", label: "AI Assistant" },
];

export async function SiteHeader() {
  const session = await auth().catch(() => null);
  const isAdminOrMod = hasAnyRole(session?.user?.roles, ["admin", "moderator"]);

  return (
    <header className="sticky top-0 z-40 border-b border-[#E5DEC9] bg-[#FAF8F4]/95 backdrop-blur-sm">
      <div className="border-b border-[#EDE7D9] bg-[#F3EFE6] px-4 py-1.5 text-center text-xs text-[#5E5A54]">
        Independent educational ecosystem &amp; community directory —{" "}
        <strong className="font-medium text-[#1A1918]">
          not an official Anthropic product
        </strong>
        .
      </div>
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#C2593F] text-white">
            <Compass className="h-5 w-5" />
          </span>
          <div>
            <span className="font-editorial block text-xl font-semibold tracking-tight text-[#1A1918]">
              Claude Atlas
            </span>
            <span className="block text-[11px] uppercase tracking-widest text-[#767067]">
              Discover · Learn · Build · Automate
            </span>
          </div>
        </Link>

        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-1 lg:flex"
        >
          {PRIMARY_NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-md px-2.5 py-1.5 text-sm font-medium text-[#4B4742] transition-colors hover:bg-[#F3EFE6] hover:text-[#1A1918]"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href="/videos/search"
            aria-label="Search Claude Atlas"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#D8D0BE] bg-[#FFFDF9] text-[#5E5A54] hover:bg-[#F3EFE6] hover:text-[#1A1918]"
          >
            <Search className="h-4 w-4" />
          </Link>
          {session?.user ? (
            <>
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8D0BE] bg-[#FFFDF9] px-3 py-1.5 text-xs font-medium text-[#1A1918] hover:bg-[#F3EFE6]"
              >
                <BookOpen className="h-3.5 w-3.5 text-[#C2593F]" />
                Dashboard
              </Link>
              {isAdminOrMod && (
                <Link
                  href="/admin"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#E8C5BB] bg-[#F7EAE6] px-3 py-1.5 text-xs font-medium text-[#9E3D26] hover:bg-[#F2DDD7]"
                >
                  <Cpu className="h-3.5 w-3.5" />
                  Admin
                </Link>
              )}
              <form
                action={async () => {
                  "use server";
                  await signOut({ redirectTo: "/" });
                }}
              >
                <button
                  type="submit"
                  className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#5E5A54] hover:bg-[#F3EFE6] hover:text-[#1A1918] cursor-pointer"
                >
                  Sign out
                </button>
              </form>
            </>
          ) : (
            <>
              <Link
                href="/auth/signin"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8D0BE] bg-[#FFFDF9] px-3 py-1.5 text-xs font-medium text-[#1A1918] hover:bg-[#F3EFE6]"
              >
                <UserCheck className="h-3.5 w-3.5 text-[#C2593F]" />
                Sign in
              </Link>
              <Link
                href="/marketplace/submit"
                className="hidden items-center gap-1.5 rounded-lg bg-[#C2593F] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#A74730] sm:inline-flex"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Submit Tool
              </Link>
            </>
          )}
        </div>
      </div>

      {/* Mobile horizontal scroll nav */}
      <nav
        aria-label="Mobile navigation"
        className="flex gap-1 overflow-x-auto border-t border-[#EDE7D9] px-4 py-2 lg:hidden"
      >
        {PRIMARY_NAV.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="shrink-0 rounded-md px-2.5 py-1 text-xs font-medium text-[#4B4742] hover:bg-[#F3EFE6]"
          >
            {item.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}

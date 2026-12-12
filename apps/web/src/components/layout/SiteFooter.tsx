import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="mt-20 border-t border-[#E5DEC9] bg-[#F3EFE6]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-1">
            <h3 className="font-editorial text-lg font-semibold text-[#1A1918]">
              Claude Atlas
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#5E5A54]">
              Discover. Learn. Build. Automate. An independent educational
              platform, verified tool directory, and GenAI engineering hub.
            </p>
            <p className="mt-3 rounded-md border border-[#E5DEC9] bg-[#FFFDF9] p-2.5 text-xs text-[#5E5A54]">
              Disclosure: Claude Atlas is an independent community-driven
              educational platform and is <strong>not</strong> an official
              Anthropic product.
            </p>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#767067]">
              Directory
            </h4>
            <ul className="mt-3 space-y-2 text-sm text-[#4B4742]">
              <li><Link href="/discover?type=mcp" className="hover:text-[#C2593F]">MCP Servers</Link></li>
              <li><Link href="/discover?type=skill" className="hover:text-[#C2593F]">Claude Skills</Link></li>
              <li><Link href="/discover?type=plugin" className="hover:text-[#C2593F]">Plugins &amp; Connectors</Link></li>
              <li><Link href="/discover?type=agent" className="hover:text-[#C2593F]">Autonomous Agents</Link></li>
              <li><Link href="/discover/compare" className="hover:text-[#C2593F]">Compare Tools</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#767067]">
              Curriculum
            </h4>
            <ul className="mt-3 space-y-2 text-sm text-[#4B4742]">
              <li><Link href="/learn" className="hover:text-[#C2593F]">Learning Paths &amp; Courses</Link></li>
              <li><Link href="/videos" className="hover:text-[#C2593F]">Video Learning Hub</Link></li>
              <li><Link href="/videos/learning-paths" className="hover:text-[#C2593F]">Video Learning Paths</Link></li>
              <li><Link href="/creative-studio" className="hover:text-[#C2593F]">Creative Studio</Link></li>
              <li><Link href="/development" className="hover:text-[#C2593F]">GenAI &amp; Code Development</Link></li>
              <li><Link href="/automation" className="hover:text-[#C2593F]">n8n &amp; Browser Automation</Link></li>
              <li><Link href="/mastery" className="hover:text-[#C2593F]">Prompt &amp; Context Mastery</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#767067]">
              Platform &amp; Protocols
            </h4>
            <ul className="mt-3 space-y-2 text-sm text-[#4B4742]">
              <li><Link href="/assistant" className="hover:text-[#C2593F]">RAG Knowledge Assistant</Link></li>
              <li><Link href="/marketplace" className="hover:text-[#C2593F]">Community Marketplace</Link></li>
              <li><Link href="/community" className="hover:text-[#C2593F]">Contributors &amp; Discussions</Link></li>
              <li><Link href="/dashboard" className="hover:text-[#C2593F]">Personal Dashboard</Link></li>
              <li><Link href="/admin" className="hover:text-[#C2593F]">Governance &amp; Evals</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-[#E5DEC9] pt-6 text-xs text-[#767067] sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} Claude Atlas. Independent educational platform.</p>
          <p>Read-only MCP · A2A Protocol · PostgreSQL pgvector · Sanity CMS</p>
        </div>
      </div>
    </footer>
  );
}

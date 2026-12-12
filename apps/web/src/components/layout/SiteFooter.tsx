import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="mt-20 border-t border-edge bg-elevated">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-1">
            <h3 className="font-editorial text-lg font-semibold text-ink">
              Claude Atlas
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-ink-muted">
              Discover. Learn. Build. Automate. An independent educational
              platform, verified tool directory, and GenAI engineering hub.
            </p>
            <p className="mt-3 rounded-lg border border-edge bg-surface p-3 text-xs leading-relaxed text-ink-muted">
              Disclosure: Claude Atlas is an independent community-driven
              educational platform and is <strong className="text-ink">not</strong> an official
              Anthropic product.
            </p>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
              Explore &amp; Directory
            </h4>
            <ul className="mt-3 space-y-2 text-sm text-ink-muted">
              <li><Link href="/discover?type=mcp" className="hover:text-accent-text">MCP Servers</Link></li>
              <li><Link href="/discover?type=skill" className="hover:text-accent-text">Claude Skills</Link></li>
              <li><Link href="/discover?type=plugin" className="hover:text-accent-text">Plugins &amp; Connectors</Link></li>
              <li><Link href="/discover?type=agent" className="hover:text-accent-text">Autonomous Agents</Link></li>
              <li><Link href="/discover/compare" className="hover:text-accent-text">Compare Tools</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
              Learn &amp; Build
            </h4>
            <ul className="mt-3 space-y-2 text-sm text-ink-muted">
              <li><Link href="/learn" className="hover:text-accent-text">Courses &amp; Claude Academy</Link></li>
              <li><Link href="/videos" className="hover:text-accent-text">YouTube Learning Hub</Link></li>
              <li><Link href="/videos/learning-paths" className="hover:text-accent-text">Video Learning Paths</Link></li>
              <li><Link href="/creative-studio" className="hover:text-accent-text">Creative Studio</Link></li>
              <li><Link href="/development" className="hover:text-accent-text">Claude Code &amp; Engineering</Link></li>
              <li><Link href="/automation" className="hover:text-accent-text">n8n &amp; Browser Automation</Link></li>
              <li><Link href="/mastery" className="hover:text-accent-text">Prompt &amp; Context Mastery</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
              Platform &amp; Protocols
            </h4>
            <ul className="mt-3 space-y-2 text-sm text-ink-muted">
              <li><Link href="/assistant" className="hover:text-accent-text">RAG Knowledge Assistant</Link></li>
              <li><Link href="/marketplace" className="hover:text-accent-text">Community Marketplace</Link></li>
              <li><Link href="/community" className="hover:text-accent-text">Contributors &amp; Discussions</Link></li>
              <li><Link href="/dashboard" className="hover:text-accent-text">Personal Dashboard</Link></li>
              <li><Link href="/admin" className="hover:text-accent-text">Governance &amp; Evals</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-edge pt-6 text-xs text-ink-subtle sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} Claude Atlas. Independent educational platform.</p>
          <p>Read-only MCP · A2A Protocol · PostgreSQL pgvector · Sanity CMS</p>
        </div>
      </div>
    </footer>
  );
}

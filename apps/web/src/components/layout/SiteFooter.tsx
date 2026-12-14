import Link from "next/link";
import { Linkedin } from "lucide-react";
import { BrandLogo } from "@/components/brand/BrandLogo";

function XBrandIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-20 border-t border-edge bg-elevated">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-1">
            <Link href="/" aria-label="Claude Atlas home" className="inline-flex items-center">
              <BrandLogo size={30} />
            </Link>
            <p className="mt-2 text-sm leading-relaxed text-ink-muted">
              Discover. Learn. Build. Automate. An independent educational
              platform, verified tool directory, and GenAI engineering hub.
            </p>
            <p className="mt-3 rounded-lg border border-edge bg-surface p-3 text-xs leading-relaxed text-ink-muted">
              Disclosure: Claude Atlas is an independent community-driven
              educational platform and is <strong className="text-ink">not</strong> an official
              Anthropic product.
            </p>
            <div className="mt-4 flex items-center gap-2.5" aria-label="Creator social profiles">
              <span className="text-xs text-ink-subtle">Creator:</span>
              <a
                href="https://x.com/sazzz_niziyan"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Sajal Singh on X (opens in new tab)"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-edge bg-surface text-ink-muted transition-colors hover:border-edge-strong hover:text-ink"
              >
                <XBrandIcon className="h-3.5 w-3.5" />
              </a>
              <a
                href="https://www.linkedin.com/in/sajal1806"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Sajal Singh on LinkedIn (opens in new tab)"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-edge bg-surface text-ink-muted transition-colors hover:border-edge-strong hover:text-ink"
              >
                <Linkedin className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
              Marketly Directory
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
              <li><Link href="/blog" className="hover:text-accent-text">AI News &amp; Blog</Link></li>
              <li><Link href="/community/pulse" className="hover:text-accent-text">AI Community Pulse</Link></li>
              <li><Link href="/assistant" className="hover:text-accent-text">RAG Knowledge Assistant</Link></li>
              <li><Link href="/about" className="hover:text-accent-text">About Claude Atlas</Link></li>
              <li><Link href="/editorial-policy" className="hover:text-accent-text">Editorial Policy</Link></li>
              <li><Link href="/methodology" className="hover:text-accent-text">Sources &amp; Methodology</Link></li>
              <li><Link href="/verification-policy" className="hover:text-accent-text">Verification Policy</Link></li>
              <li><Link href="/contact" className="hover:text-accent-text">Contact &amp; Corrections</Link></li>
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

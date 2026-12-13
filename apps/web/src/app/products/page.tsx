import Link from "next/link";
import { ArrowRight, Boxes, ExternalLink, Layers, ShieldCheck } from "lucide-react";
import { SectionHeroBanner } from "@/components/layout/SectionHeroBanner";
import { Badge, Card } from "@/components/ui/primitives";
import {
  CLAUDE_PRODUCTS,
  OFFICIAL_EXTERNAL_RESOURCES,
  type ClaudeProductEntry,
} from "@/lib/products";

const GROUPS: ClaudeProductEntry["group"][] = [
  "Core Products",
  "Agent & Extension Primitives",
  "Platform & Learning Resources",
];

export default function ProductsDirectoryPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <SectionHeroBanner
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Marketly", href: "/marketly" },
          { label: "Collections" },
        ]}
        backLink={{ label: "Back to Marketly", href: "/marketly" }}
        badge="Curated Collections · Official Ecosystem Guide"
        title="Explore Claude Products, Agent Primitives & Curated Collections"
        description="Understand every layer of the Claude ecosystem—from Claude Web/Desktop and Claude Cowork to Claude Code, Managed Agents, Agent SDK, Skills, Plugins, Hooks, and MCP—paired directly with verified Anthropic documentation and real companion tools."
        actions={
          <>
            <Link
              href="/discover"
              className="inline-flex h-10 items-center rounded-lg bg-accent px-4 text-xs font-medium text-on-accent hover:bg-accent-hover"
            >
              Browse All Directory Resources
            </Link>
            <a
              href="#official-resources"
              className="inline-flex h-10 items-center rounded-lg border border-edge-strong bg-elevated px-4 text-xs font-medium text-ink hover:bg-muted"
            >
              Official Anthropic Links
            </a>
          </>
        }
        sectionNav="marketly"
      />

      {GROUPS.map((group) => {
        const items = CLAUDE_PRODUCTS.filter((p) => p.group === group);
        return (
          <section key={group} className="mt-12">
            <div className="flex items-center gap-2">
              {group === "Core Products" ? (
                <Boxes className="h-5 w-5 text-accent-text" aria-hidden="true" />
              ) : (
                <Layers className="h-5 w-5 text-accent-text" aria-hidden="true" />
              )}
              <h2 className="font-editorial text-2xl font-semibold text-ink">{group}</h2>
            </div>

            <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((product) => (
                <Link key={product.slug} href={`/products/${product.slug}`} className="block h-full">
                  <Card variant="interactive" className="flex h-full flex-col justify-between p-6">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <Badge tone="verified">
                          <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                          Verified Product Guide
                        </Badge>
                      </div>
                      <h3 className="font-editorial mt-3 text-xl font-semibold text-ink">
                        {product.name}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                        {product.tagline}
                      </p>
                      <p className="mt-3 text-[11px] text-ink-subtle">
                        {product.availabilityNote}
                      </p>
                    </div>
                    <div className="mt-5 flex items-center justify-between border-t border-edge pt-3 text-xs font-medium text-accent-text">
                      <span>Read architecture &amp; workflows</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </div>
                  </Card>
                </Link>
              ))}
            </div>
          </section>
        );
      })}

      {/* Official Resource Navigation */}
      <section id="official-resources" className="mt-16 border-t border-edge pt-12">
        <div className="max-w-3xl">
          <Badge tone="verified">External Official Destinations</Badge>
          <h2 className="font-editorial mt-3 text-3xl font-semibold text-ink">
            Official Anthropic Resource Navigation
          </h2>
          <p className="mt-2 text-sm text-ink-muted">
            Direct, clearly labeled links to official Anthropic documentation portals, repositories,
            and educational properties—explaining what each contains and who should use it.
          </p>
        </div>

        <div className="mt-6 grid gap-5 md:grid-cols-2">
          {OFFICIAL_EXTERNAL_RESOURCES.map((res) => (
            <Card key={res.name} className="flex flex-col justify-between p-6">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <Badge tone="neutral">{res.category}</Badge>
                  <span className="text-[11px] font-medium text-ink-subtle">External Site</span>
                </div>
                <h3 className="font-editorial mt-3 text-xl font-semibold text-ink">{res.name}</h3>
                <p className="mt-2 text-xs leading-relaxed text-ink-muted">
                  <strong className="text-ink">Contains:</strong> {res.contains}
                </p>
                <p className="mt-2 text-xs leading-relaxed text-ink-muted">
                  <strong className="text-ink">Best for:</strong> {res.whoShouldUse}
                </p>
              </div>
              <div className="mt-5 border-t border-edge pt-3">
                <a
                  href={res.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent-text hover:underline"
                >
                  Open {res.name} (External)
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}

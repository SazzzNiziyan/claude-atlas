import Link from "next/link";
import { Code2, Cpu, Database, GitBranch, Plug, Server, Terminal } from "lucide-react";
import { Badge, Breadcrumbs, Card } from "@/components/ui/primitives";
import { listTutorialsMetadata } from "@/lib/catalog";

export const dynamic = "force-dynamic";

const DEV_TRACKS = [
  { title: "Claude Code", desc: "Repository navigation, CLAUDE.md conventions, custom skills, and test-driven editing.", icon: Terminal },
  { title: "Frontend Engineering", desc: "Next.js App Router, React Server Components, accessible forms, and Motion UI.", icon: Code2 },
  { title: "Backend & APIs", desc: "Typed REST/RPC APIs, FastAPI, Pydantic v2, Drizzle ORM, and transactional integrity.", icon: Server },
  { title: "DevOps & CI/CD", desc: "Docker Compose, GitHub Actions, migration gating, and secret hygiene.", icon: GitBranch },
  { title: "MCP Development", desc: "Build read-only and scoped Model Context Protocol servers with schema validation.", icon: Plug },
  { title: "Agent & RAG Engineering", desc: "LangGraph stateful checkpointing, pgvector hybrid retrieval, and A2A interoperability.", icon: Cpu },
  { title: "Database & pgvector", desc: "HNSW cosine indexes, GIN tsvector FTS, and Reciprocal Rank Fusion.", icon: Database },
];

export default async function DevelopmentPage() {
  const { tutorials } = await listTutorialsMetadata({ module: "development" });

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Development" }]} />

      <div className="border-b border-edge pb-8">
        <Badge tone="terracotta">Developer Engineering Hub</Badge>
        <h1 className="font-editorial mt-3 text-4xl font-semibold text-ink">
          Claude Code, Full-Stack, MCP, Agents &amp; Hybrid RAG
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-ink-muted">
          Production engineering patterns for integrating Claude into TypeScript,
          Python, PostgreSQL, and multi-agent architectures.
        </p>
      </div>

      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {DEV_TRACKS.map((track) => {
          const Icon = track.icon;
          return (
            <Card key={track.title} className="p-5">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-accent-soft text-accent-text">
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
              <h2 className="font-editorial mt-3 text-lg font-semibold text-ink">
                {track.title}
              </h2>
              <p className="mt-1.5 text-sm text-ink-muted">{track.desc}</p>
            </Card>
          );
        })}
      </div>

      <section className="mt-12">
        <h2 className="font-editorial text-2xl font-semibold text-ink">
          Technical Engineering Guides
        </h2>
        <div className="mt-4 grid gap-5 md:grid-cols-2">
          {tutorials.map((tut) => (
            <Link key={tut.slug} href={`/learn/${tut.slug}`}>
              <Card variant="interactive" className="p-6">
                <div className="flex justify-between">
                  <Badge tone="neutral">{tut.contentType}</Badge>
                  <span className="text-xs text-ink-subtle">{tut.estimatedMinutes} min</span>
                </div>
                <h3 className="font-editorial mt-3 text-xl font-semibold text-ink">
                  {tut.title}
                </h3>
                <p className="mt-2 text-sm text-ink-muted">{tut.summary}</p>
              </Card>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}

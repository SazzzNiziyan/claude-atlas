"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircle2, ExternalLink, Newspaper, Radio, ShieldCheck, XCircle } from "lucide-react";
import { Badge, Card } from "@/components/ui/primitives";

interface NewsSourceItem {
  slug: string;
  name: string;
  publisher: string;
  homepageUrl: string;
  sourceType: string;
  isApproved: boolean;
  isEnabled: boolean;
  lastError: string | null;
  articleCount: number;
}

interface PendingArticleItem {
  slug: string;
  title: string;
  categoryName: string;
  sourcePublisher: string | null;
}

interface PendingPulseItem {
  slug: string;
  platform: string;
  authorHandle: string;
  postText: string;
  originalUrl: string;
}

export function AdminEditorialPanel({
  newsSources,
  pendingArticles: initialArticles,
  pendingPulse: initialPulse,
  publishedArticleCount,
}: {
  newsSources: NewsSourceItem[];
  pendingArticles: PendingArticleItem[];
  pendingPulse: PendingPulseItem[];
  publishedArticleCount: number;
}) {
  const [articles, setArticles] = useState(initialArticles);
  const [pulse, setPulse] = useState(initialPulse);
  const [seoCheckMsg, setSeoCheckMsg] = useState<string | null>(null);
  const [busySlug, setBusySlug] = useState<string | null>(null);

  async function handleEditorialAction(
    action: "approve_article" | "reject_article" | "approve_pulse" | "reject_pulse",
    slug: string,
  ) {
    setBusySlug(slug);
    try {
      const res = await fetch("/api/admin/editorial", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, slug }),
      });
      if (res.ok) {
        if (action.includes("article")) {
          setArticles((prev) => prev.filter((a) => a.slug !== slug));
        } else {
          setPulse((prev) => prev.filter((p) => p.slug !== slug));
        }
      }
    } finally {
      setBusySlug(null);
    }
  }

  async function runSeoValidation() {
    setSeoCheckMsg("Validating metadata...");
    try {
      const res = await fetch("/api/admin/editorial", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "validate_seo" }),
      });
      if (res.ok) {
        const data = (await res.json()) as { checkedArticles: number; issueCount: number };
        setSeoCheckMsg(
          `Checked ${data.checkedArticles} published articles: ${data.issueCount} metadata issues found.`,
        );
      } else {
        setSeoCheckMsg("SEO validation failed.");
      }
    } catch {
      setSeoCheckMsg("SEO validation unavailable.");
    }
  }

  return (
    <section className="mt-10 space-y-6" aria-labelledby="admin-editorial-heading">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="admin-editorial-heading" className="font-editorial text-2xl font-semibold text-ink">
            Editorial, News Ingestion &amp; SEO Operations
          </h2>
          <p className="mt-0.5 text-xs text-ink-muted">
            Manage approved newsrooms/RSS sources, review AI-assisted drafts, moderate Community
            Pulse posts, and validate SEO metadata.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={runSeoValidation}
            className="inline-flex items-center gap-1.5 rounded-lg border border-edge bg-surface px-3 py-1.5 text-xs font-semibold text-ink hover:border-terracotta cursor-pointer"
          >
            <ShieldCheck className="h-3.5 w-3.5 text-accent-text" /> Validate SEO Metadata
          </button>
          <Link
            href="/sitemap.xml"
            target="_blank"
            className="inline-flex items-center gap-1 rounded-lg border border-edge bg-surface px-3 py-1.5 text-xs font-medium text-ink-muted hover:text-ink"
          >
            sitemap.xml <ExternalLink className="h-3 w-3" />
          </Link>
        </div>
      </div>

      {seoCheckMsg && (
        <div className="rounded-xl border border-edge bg-surface-secondary px-4 py-2.5 text-xs text-ink">
          {seoCheckMsg}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        {/* News Sources */}
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <h3 className="font-editorial flex items-center gap-1.5 text-lg font-semibold text-ink">
              <Newspaper className="h-4 w-4 text-accent-text" /> Approved News Sources
            </h3>
            <Badge tone="neutral">{publishedArticleCount} published</Badge>
          </div>
          <ul className="mt-4 space-y-2.5 text-xs">
            {newsSources.map((src) => (
              <li
                key={src.slug}
                className="flex items-center justify-between gap-2 border-b border-edge pb-2"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium text-ink">{src.name}</p>
                  <p className="truncate text-[11px] text-ink-subtle">
                    {src.publisher} · {src.sourceType}
                  </p>
                </div>
                <Badge tone={src.lastError ? "warning" : "verified"}>
                  {src.lastError ? "Error" : "Ready"}
                </Badge>
              </li>
            ))}
          </ul>
        </Card>

        {/* Pending Blog Articles */}
        <Card className="p-5">
          <h3 className="font-editorial text-lg font-semibold text-ink">
            Article Approval Queue ({articles.length})
          </h3>
          {articles.length === 0 ? (
            <p className="mt-3 text-xs text-ink-muted">
              No pending blog drafts waiting for editorial review.
            </p>
          ) : (
            <ul className="mt-4 space-y-3 text-xs">
              {articles.map((art) => (
                <li key={art.slug} className="rounded-lg border border-edge p-3">
                  <p className="font-semibold text-ink">{art.title}</p>
                  <p className="mt-0.5 text-[11px] text-ink-subtle">
                    {art.categoryName} · {art.sourcePublisher ?? "Internal"}
                  </p>
                  <div className="mt-2.5 flex gap-2">
                    <button
                      type="button"
                      disabled={busySlug === art.slug}
                      onClick={() => handleEditorialAction("approve_article", art.slug)}
                      className="inline-flex items-center gap-1 rounded bg-terracotta px-2.5 py-1 text-[11px] font-semibold text-accent-on-solid cursor-pointer"
                    >
                      <CheckCircle2 className="h-3 w-3" /> Publish
                    </button>
                    <button
                      type="button"
                      disabled={busySlug === art.slug}
                      onClick={() => handleEditorialAction("reject_article", art.slug)}
                      className="inline-flex items-center gap-1 rounded border border-edge px-2.5 py-1 text-[11px] text-ink-muted cursor-pointer"
                    >
                      <XCircle className="h-3 w-3" /> Reject
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        {/* Pending Community Pulse */}
        <Card className="p-5">
          <h3 className="font-editorial flex items-center gap-1.5 text-lg font-semibold text-ink">
            <Radio className="h-4 w-4 text-accent-text" /> Community Pulse Moderation ({pulse.length})
          </h3>
          {pulse.length === 0 ? (
            <p className="mt-3 text-xs text-ink-muted">
              No pending social posts in moderation queue.
            </p>
          ) : (
            <ul className="mt-4 space-y-3 text-xs">
              {pulse.map((post) => (
                <li key={post.slug} className="rounded-lg border border-edge p-3">
                  <div className="flex items-center justify-between gap-2">
                    <Badge tone="neutral">{post.platform}</Badge>
                    <span className="text-[11px] text-ink-subtle">{post.authorHandle}</span>
                  </div>
                  <p className="mt-1.5 line-clamp-2 text-ink-muted">{post.postText}</p>
                  <div className="mt-2.5 flex gap-2">
                    <button
                      type="button"
                      disabled={busySlug === post.slug}
                      onClick={() => handleEditorialAction("approve_pulse", post.slug)}
                      className="inline-flex items-center gap-1 rounded bg-terracotta px-2.5 py-1 text-[11px] font-semibold text-accent-on-solid cursor-pointer"
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      disabled={busySlug === post.slug}
                      onClick={() => handleEditorialAction("reject_pulse", post.slug)}
                      className="inline-flex items-center gap-1 rounded border border-edge px-2.5 py-1 text-[11px] text-ink-muted cursor-pointer"
                    >
                      Reject
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </section>
  );
}

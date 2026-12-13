import { redirect } from "next/navigation";
import { desc, eq, sql } from "drizzle-orm";
import { auth } from "@/auth";
import { AdminConsoleClient } from "@/components/admin/AdminConsoleClient";
import { AdminEditorialPanel } from "@/components/admin/AdminEditorialPanel";
import { CatalogSyncControls } from "@/components/admin/CatalogSyncControls";
import { db } from "@/db";
import {
  aiUsage,
  auditLogs,
  catalogSyncRuns,
  evaluations,
  guardrailEvents,
  reviewQueues,
  roles,
  sourceDiscoveryLogs,
  sources,
  tools,
  tutorialsMetadata,
  userRoles,
  users,
  videoDiscoveryRuns,
  videos,
} from "@/db/schema";
import {
  listNewsSourcesStatus,
  listPendingBlogArticles,
  listPublishedArticles,
} from "@/lib/blog";
import { listEcosystemSources, type CatalogSource } from "@/lib/catalog";
import { listPendingPulsePosts } from "@/lib/pulse";
import { hasAnyRole } from "@/lib/rbac";
import { isSanityConfigured } from "@/lib/sanity";
import { Badge, Breadcrumbs, Card } from "@/components/ui/primitives";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const session = await auth().catch(() => null);
  if (!session?.user) {
    redirect("/auth/signin");
  }
  if (!hasAnyRole(session.user.roles, ["admin", "moderator"])) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16">
        <Card className="p-8 text-center">
          <Badge tone="warning">403 Forbidden</Badge>
          <h1 className="font-editorial mt-3 text-3xl font-semibold text-ink">
            Administrator or Moderator Role Required
          </h1>
          <p className="mt-2 text-sm text-ink-muted">
            Your current role ({session.user.roles.join(", ")}) cannot access governance queues or AI observability.
          </p>
        </Card>
      </div>
    );
  }

  let queueItems: Array<{
    id: string;
    queueType: string;
    candidateTitle: string;
    status: string;
    evidence: Record<string, unknown>;
  }> = [];
  let usersList: Array<{
    id: string;
    name: string;
    email: string;
    username: string;
    roleSlug: string;
  }> = [];
  let usageStats = {
    totalRequests: 0,
    totalCostUsd: "0.0000",
    cachedTokens: 0,
    cacheHits: 0,
  };
  let recentEvals: Array<{
    id: string;
    datasetName: string;
    metricName: string;
    score: string;
    passed: boolean;
  }> = [];
  let recentGuardrails: Array<{
    id: string;
    eventType: string;
    severity: string;
    ruleName: string;
    blocked: boolean;
  }> = [];
  let videosList: Array<{
    id: string;
    youtubeVideoId: string;
    title: string;
    difficulty: string;
    availabilityStatus: string;
    reviewStatus: string;
    publicationStatus: string;
  }> = [];
  let videoRuns: Array<{
    id: string;
    provider: string;
    query: string;
    status: string;
    discoveredCount: number;
    duplicateCount: number;
  }> = [];
  let sourcesList: CatalogSource[] = [];
  let catalogRuns: Array<{
    id: string;
    sourceKey: string;
    status: string;
    startedAt: Date;
    finishedAt: Date | null;
    discoveredCount: number;
    insertedCount: number;
    updatedCount: number;
    unchangedCount: number;
    duplicateCount: number;
    rejectedCount: number;
    failedCount: number;
    notes: Record<string, unknown>;
  }> = [];
  let sourceLogs: Array<{
    id: string;
    sourceName: string;
    status: string;
    discoveredCount: number;
    importedCount: number;
    duplicateCount: number;
  }> = [];
  let toolMergeOptions: Array<{ id: string; name: string; slug: string }> = [];
  let tutorialsOptions: Array<{ id: string; title: string }> = [];
  let recentAudits: Array<{
    id: string;
    action: string;
    resourceType: string;
    resourceId: string;
  }> = [];
  let analytics = { toolsCount: 0, tutorialsCount: 0, videosCount: 0, usersCount: 0 };

  try {
    queueItems = await db
      .select({
        id: reviewQueues.id,
        queueType: reviewQueues.queueType,
        candidateTitle: reviewQueues.candidateTitle,
        status: reviewQueues.status,
        evidence: reviewQueues.evidence,
      })
      .from(reviewQueues)
      .orderBy(desc(reviewQueues.createdAt))
      .limit(20);

    const userRows = await db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        username: users.username,
        roleSlug: roles.slug,
      })
      .from(users)
      .leftJoin(userRoles, eq(users.id, userRoles.userId))
      .leftJoin(roles, eq(userRoles.roleId, roles.id))
      .limit(25);

    usersList = userRows.map((u) => ({
      ...u,
      roleSlug: u.roleSlug ?? "member",
    }));

    const [agg] = await db
      .select({
        totalRequests: sql<number>`COUNT(*)::int`,
        totalCostUsd: sql<string>`COALESCE(SUM(${aiUsage.estimatedCostUsd}), 0)::numeric(10,4)::text`,
        cachedTokens: sql<number>`COALESCE(SUM(${aiUsage.cachedInputTokens}), 0)::int`,
        cacheHits: sql<number>`COALESCE(SUM(CASE WHEN ${aiUsage.cacheHit} THEN 1 ELSE 0 END), 0)::int`,
      })
      .from(aiUsage);
    if (agg) usageStats = agg;

    recentEvals = await db
      .select({
        id: evaluations.id,
        datasetName: evaluations.datasetName,
        metricName: evaluations.metricName,
        score: evaluations.score,
        passed: evaluations.passed,
      })
      .from(evaluations)
      .orderBy(desc(evaluations.createdAt))
      .limit(10);

    recentGuardrails = await db
      .select({
        id: guardrailEvents.id,
        eventType: guardrailEvents.eventType,
        severity: guardrailEvents.severity,
        ruleName: guardrailEvents.ruleName,
        blocked: guardrailEvents.blocked,
      })
      .from(guardrailEvents)
      .orderBy(desc(guardrailEvents.createdAt))
      .limit(10);

    videosList = await db
      .select({
        id: videos.id,
        youtubeVideoId: videos.youtubeVideoId,
        title: videos.title,
        difficulty: videos.difficulty,
        availabilityStatus: videos.availabilityStatus,
        reviewStatus: videos.reviewStatus,
        publicationStatus: videos.publicationStatus,
      })
      .from(videos)
      .orderBy(desc(videos.createdAt))
      .limit(20);

    videoRuns = await db
      .select({
        id: videoDiscoveryRuns.id,
        provider: videoDiscoveryRuns.provider,
        query: videoDiscoveryRuns.query,
        status: videoDiscoveryRuns.status,
        discoveredCount: videoDiscoveryRuns.discoveredCount,
        duplicateCount: videoDiscoveryRuns.duplicateCount,
      })
      .from(videoDiscoveryRuns)
      .orderBy(desc(videoDiscoveryRuns.startedAt))
      .limit(8);

    tutorialsOptions = await db
      .select({ id: tutorialsMetadata.id, title: tutorialsMetadata.title })
      .from(tutorialsMetadata)
      .limit(30);

    recentAudits = await db
      .select({
        id: auditLogs.id,
        action: auditLogs.action,
        resourceType: auditLogs.resourceType,
        resourceId: auditLogs.resourceId,
      })
      .from(auditLogs)
      .orderBy(desc(auditLogs.createdAt))
      .limit(10);

    const [{ sources: fetchedSources }] = await Promise.all([listEcosystemSources()]);
    sourcesList = fetchedSources;

    catalogRuns = await db
      .select({
        id: catalogSyncRuns.id,
        sourceKey: catalogSyncRuns.sourceKey,
        status: catalogSyncRuns.status,
        startedAt: catalogSyncRuns.startedAt,
        finishedAt: catalogSyncRuns.finishedAt,
        discoveredCount: catalogSyncRuns.discoveredCount,
        insertedCount: catalogSyncRuns.insertedCount,
        updatedCount: catalogSyncRuns.updatedCount,
        unchangedCount: catalogSyncRuns.unchangedCount,
        duplicateCount: catalogSyncRuns.duplicateCount,
        rejectedCount: catalogSyncRuns.rejectedCount,
        failedCount: catalogSyncRuns.failedCount,
        notes: catalogSyncRuns.notes,
      })
      .from(catalogSyncRuns)
      .orderBy(desc(catalogSyncRuns.startedAt))
      .limit(15);

    const rawSourceLogs = await db
      .select({
        id: sourceDiscoveryLogs.id,
        sourceName: sources.name,
        status: sourceDiscoveryLogs.status,
        discoveredCount: sourceDiscoveryLogs.discoveredCount,
        importedCount: sourceDiscoveryLogs.importedCount,
        duplicateCount: sourceDiscoveryLogs.duplicateCount,
      })
      .from(sourceDiscoveryLogs)
      .innerJoin(sources, eq(sourceDiscoveryLogs.sourceId, sources.id))
      .orderBy(desc(sourceDiscoveryLogs.startedAt))
      .limit(12);
    sourceLogs = rawSourceLogs;

    toolMergeOptions = await db
      .select({ id: tools.id, name: tools.name, slug: tools.slug })
      .from(tools)
      .where(eq(tools.publicationStatus, "published"))
      .limit(120);

    const [tCnt] = await db.select({ c: sql<number>`COUNT(*)::int` }).from(tools);
    const [tutCnt] = await db.select({ c: sql<number>`COUNT(*)::int` }).from(tutorialsMetadata);
    const [vCnt] = await db.select({ c: sql<number>`COUNT(*)::int` }).from(videos);
    const [uCnt] = await db.select({ c: sql<number>`COUNT(*)::int` }).from(users);
    analytics = {
      toolsCount: tCnt?.c ?? 0,
      tutorialsCount: tutCnt?.c ?? 0,
      videosCount: vCnt?.c ?? 0,
      usersCount: uCnt?.c ?? 0,
    };
  } catch {
    const fallbackSources = await listEcosystemSources();
    sourcesList = fallbackSources.sources;
  }

  const sourceQuality = {
    registered: sourcesList.length,
    accessed: sourcesList.filter(
      (s) => s.lastDiscoveryStatus === "success" || s.accessStatus === "complete" || s.accessStatus === "partial",
    ).length,
    failed: sourcesList.filter((s) => s.failedCount > 0 || s.lastDiscoveryStatus === "failed").length,
    discovered: sourcesList.reduce((acc, s) => acc + s.discoveredCount, 0),
    validated: sourcesList.reduce((acc, s) => acc + s.validatedCount, 0),
    imported: sourcesList.reduce((acc, s) => acc + s.importedCount, 0),
    rejected: sourcesList.reduce((acc, s) => acc + s.rejectedCount, 0),
    duplicatesLogged: sourceLogs.reduce((acc, l) => acc + l.duplicateCount, 0),
    pendingApproval: queueItems.filter((q) => q.status === "pending").length,
    brokenLinks: sourcesList.reduce((acc, s) => acc + s.brokenLinksCount, 0),
    outdated: sourcesList.reduce((acc, s) => acc + s.outdatedCount, 0),
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Admin Console" }]} />

      <div className="border-b border-edge pb-8">
        <Badge tone="terracotta">Governance &amp; Observability</Badge>
        <h1 className="font-editorial mt-3 text-4xl font-semibold text-ink">
          Claude Atlas Administration Console
        </h1>
        <p className="mt-2 text-sm text-ink-muted">
          Human-in-the-loop discovery approvals, external source coverage, community moderation, AI cost tracking, evaluations, and RBAC.
        </p>
      </div>

      {/* AI Cost & Observability Summary */}
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-5">
          <span className="text-xs uppercase tracking-wider text-ink-subtle">Total AI Calls</span>
          <p className="font-mono-code mt-2 text-3xl font-semibold text-ink">
            {usageStats.totalRequests}
          </p>
        </Card>
        <Card className="p-5">
          <span className="text-xs uppercase tracking-wider text-ink-subtle">Tracked AI Spend</span>
          <p className="font-mono-code mt-2 text-3xl font-semibold text-accent-text">
            ${usageStats.totalCostUsd}
          </p>
        </Card>
        <Card className="p-5">
          <span className="text-xs uppercase tracking-wider text-ink-subtle">Prompt Cached Tokens</span>
          <p className="font-mono-code mt-2 text-3xl font-semibold text-verified">
            {usageStats.cachedTokens}
          </p>
        </Card>
        <Card className="p-5">
          <span className="text-xs uppercase tracking-wider text-ink-subtle">Semantic Cache Hits</span>
          <p className="font-mono-code mt-2 text-3xl font-semibold text-ink">
            {usageStats.cacheHits}
          </p>
        </Card>
      </div>

      {/* Platform Analytics & Sanity CMS Status */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <Card className="p-4">
          <span className="text-xs text-ink-subtle">Directory Tools</span>
          <p className="font-mono-code mt-1 text-2xl font-semibold text-ink">{analytics.toolsCount}</p>
        </Card>
        <Card className="p-4">
          <span className="text-xs text-ink-subtle">Editorial Guides</span>
          <p className="font-mono-code mt-1 text-2xl font-semibold text-ink">{analytics.tutorialsCount}</p>
        </Card>
        <Card className="p-4">
          <span className="text-xs text-ink-subtle">Curated Videos</span>
          <p className="font-mono-code mt-1 text-2xl font-semibold text-ink">{analytics.videosCount}</p>
        </Card>
        <Card className="p-4">
          <span className="text-xs text-ink-subtle">Registered Users</span>
          <p className="font-mono-code mt-1 text-2xl font-semibold text-ink">{analytics.usersCount}</p>
        </Card>
        <Card className="p-4">
          <span className="text-xs text-ink-subtle">Sanity Editorial CMS</span>
          <p className="mt-1 text-xs font-medium text-ink">
            {isSanityConfigured() ? "Connected" : "Awaiting Project ID"} ·{" "}
            <span className="font-mono-code text-accent-text">/api/webhooks/sanity</span>
          </p>
        </Card>
      </div>

      {/* Data-Quality & Source Import Monitoring */}
      <Card className="mt-6 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-editorial text-lg font-semibold text-ink">
            Data-Quality &amp; Source Monitoring Snapshot
          </h2>
          <span className="text-xs text-ink-subtle">
            Live counts across registered external sources &amp; review queue
          </span>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-3 lg:grid-cols-6 text-xs">
          <div className="rounded-lg border border-edge bg-elevated p-3">
            <span className="text-ink-subtle">Sources (OK / Fail)</span>
            <p className="font-mono-code mt-1 text-lg font-semibold text-ink">
              {sourceQuality.accessed}/{sourceQuality.registered} · {sourceQuality.failed} fail
            </p>
          </div>
          <div className="rounded-lg border border-edge bg-elevated p-3">
            <span className="text-ink-subtle">Discovered / Validated</span>
            <p className="font-mono-code mt-1 text-lg font-semibold text-ink">
              {sourceQuality.discovered} / {sourceQuality.validated}
            </p>
          </div>
          <div className="rounded-lg border border-edge bg-elevated p-3">
            <span className="text-ink-subtle">Imported / Dups Logged</span>
            <p className="font-mono-code mt-1 text-lg font-semibold text-verified">
              {sourceQuality.imported} / {sourceQuality.duplicatesLogged}
            </p>
          </div>
          <div className="rounded-lg border border-edge bg-elevated p-3">
            <span className="text-ink-subtle">Rejected / Pending Review</span>
            <p className="font-mono-code mt-1 text-lg font-semibold text-accent-text">
              {sourceQuality.rejected} / {sourceQuality.pendingApproval}
            </p>
          </div>
          <div className="rounded-lg border border-edge bg-elevated p-3">
            <span className="text-ink-subtle">Broken External Links</span>
            <p className="font-mono-code mt-1 text-lg font-semibold text-ink">
              {sourceQuality.brokenLinks}
            </p>
          </div>
          <div className="rounded-lg border border-edge bg-elevated p-3">
            <span className="text-ink-subtle">Outdated (&gt;30d)</span>
            <p className="font-mono-code mt-1 text-lg font-semibold text-ink">
              {sourceQuality.outdated}
            </p>
          </div>
        </div>
      </Card>

      <div className="mt-8">
        <AdminConsoleClient
          queueItems={queueItems}
          usersList={usersList}
          videosList={videosList}
          tutorialsOptions={tutorialsOptions}
          sourcesList={sourcesList}
          toolMergeOptions={toolMergeOptions}
        />
      </div>

      {recentAudits.length > 0 && (
        <Card className="mt-8 p-6">
          <h2 className="font-editorial text-xl font-semibold text-ink">
            Security &amp; Governance Audit Log
          </h2>
          <ul className="mt-3 space-y-2 text-xs">
            {recentAudits.map((a) => (
              <li key={a.id} className="flex items-center justify-between border-b border-edge pb-2">
                <span className="font-mono-code font-medium text-ink">{a.action}</span>
                <span className="text-ink-muted">
                  {a.resourceType}: {a.resourceId}
                </span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {(catalogRuns.length > 0 || hasAnyRole(session.user.roles, ["admin"])) && (
        <Card className="mt-8 p-6">
          <h2 className="font-editorial text-xl font-semibold text-ink">Catalogue Synchronisation</h2>
          <p className="mt-1 text-xs text-ink-muted">
            Recent connector runs (MCP Registry, Smithery, skills.sh, GitHub plugin marketplaces, GitHub enrichment).
            Run with <code className="font-mono-code">python -m app.catalog_sync.cli run &lt;source&gt;</code>; runs resume from checkpoints.
          </p>
          {hasAnyRole(session.user.roles, ["admin"]) && <CatalogSyncControls />}
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-ink-subtle">
                <tr>
                  {["Source", "Status", "Started", "Discovered", "Inserted", "Updated", "Unchanged", "Duplicates", "Rejected", "Failed"].map((h) => (
                    <th key={h} className="py-1.5 pr-3 font-medium">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {catalogRuns.map((r) => {
                  const gaps = Array.isArray(r.notes?.coverage_gaps) ? (r.notes.coverage_gaps as string[]) : [];
                  return (
                    <tr key={r.id} className="border-t border-edge align-top text-ink-muted" title={gaps.join("\n") || undefined}>
                      <td className="py-1.5 pr-3 font-medium text-ink">{r.sourceKey}</td>
                      <td className="py-1.5 pr-3">
                        <Badge tone={r.status === "completed" ? "verified" : r.status === "failed" ? "danger" : "warning"}>{r.status}</Badge>
                        {gaps.length > 0 && <span className="ml-1 text-[10px] text-warning">{gaps.length} gap{gaps.length === 1 ? "" : "s"}</span>}
                      </td>
                      <td className="py-1.5 pr-3">{r.startedAt.toISOString().slice(0, 16).replace("T", " ")}</td>
                      {[r.discoveredCount, r.insertedCount, r.updatedCount, r.unchangedCount, r.duplicateCount, r.rejectedCount, r.failedCount].map((n, i) => (
                        <td key={i} className="py-1.5 pr-3 font-mono-code">{n.toLocaleString()}</td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {sourceLogs.length > 0 && (
        <Card className="mt-8 p-6">
          <h2 className="font-editorial text-xl font-semibold text-ink">
            External Source Synchronization History
          </h2>
          <ul className="mt-3 space-y-2 text-xs">
            {sourceLogs.map((l) => (
              <li key={l.id} className="flex items-center justify-between border-b border-edge pb-2">
                <span className="text-ink">
                  <strong>{l.sourceName}</strong>
                </span>
                <span className="text-ink-muted">
                  discovered={l.discoveredCount} · imported={l.importedCount} · dup={l.duplicateCount} ·{" "}
                  <Badge tone={l.status === "complete" ? "verified" : "warning"}>{l.status}</Badge>
                </span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {videoRuns.length > 0 && (
        <Card className="mt-8 p-6">
          <h2 className="font-editorial text-xl font-semibold text-ink">
            YouTube Discovery Run History
          </h2>
          <ul className="mt-3 space-y-2 text-xs">
            {videoRuns.map((r) => (
              <li key={r.id} className="flex items-center justify-between border-b border-edge pb-2 text-ink-muted">
                <span>
                  <strong className="text-ink">{r.query}</strong> via {r.provider}
                </span>
                <span>
                  +{r.discoveredCount} new · {r.duplicateCount} dup · {r.status}
                </span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <Card className="p-6">
          <h2 className="font-editorial text-xl font-semibold text-ink">
            Recent Evaluation Metrics ({recentEvals.length})
          </h2>
          {recentEvals.length === 0 ? (
            <p className="mt-3 text-sm text-ink-muted">
              Run the reproducible eval baseline above to record metric snapshots.
            </p>
          ) : (
            <ul className="mt-4 space-y-2 text-xs">
              {recentEvals.map((ev) => (
                <li key={ev.id} className="flex items-center justify-between border-b border-edge pb-2">
                  <span className="text-ink-muted">
                    <strong className="text-ink">{ev.metricName}</strong> ({ev.datasetName})
                  </span>
                  <Badge tone={ev.passed ? "verified" : "warning"}>
                    {ev.score} {ev.passed ? "PASS" : "FAIL"}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="p-6">
          <h2 className="font-editorial text-xl font-semibold text-ink">
            Guardrail Events ({recentGuardrails.length})
          </h2>
          {recentGuardrails.length === 0 ? (
            <p className="mt-3 text-sm text-ink-muted">No guardrail violations recorded.</p>
          ) : (
            <ul className="mt-4 space-y-2 text-xs">
              {recentGuardrails.map((g) => (
                <li key={g.id} className="flex items-center justify-between border-b border-edge pb-2">
                  <span className="text-ink-muted">
                    <strong className="text-ink">{g.ruleName}</strong> ({g.eventType})
                  </span>
                  <Badge tone="warning">{g.severity}</Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <AdminEditorialPanel
        newsSources={await listNewsSourcesStatus()}
        pendingArticles={await listPendingBlogArticles()}
        pendingPulse={await listPendingPulsePosts()}
        publishedArticleCount={(await listPublishedArticles({ limit: 100 })).length}
      />
    </div>
  );
}

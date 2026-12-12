"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { AlertBanner, Card, Input, Select, Textarea } from "@/components/ui/primitives";

export function SubmissionForm() {
  const router = useRouter();
  const [submissionType, setSubmissionType] = useState("mcp");
  const [title, setTitle] = useState("");
  const [tagline, setTagline] = useState("");
  const [description, setDescription] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const [categorySlug, setCategorySlug] = useState("mcp-servers");
  const [pricingModel, setPricingModel] = useState("open_source");
  const [installCommand, setInstallCommand] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setSuccess(null);

    const res = await fetch("/api/submissions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        submissionType,
        title,
        tagline,
        description,
        sourceUrl,
        categorySlug,
        pricingModel,
        installCommand: installCommand || undefined,
      }),
    });
    const data = await res.json();
    setBusy(false);

    if (!res.ok) {
      setError(data.error ?? "Submission failed.");
      return;
    }

    setSuccess("Submitted! Your listing is queued for human moderation.");
    router.refresh();
  }

  return (
    <Card className="p-6 sm:p-8">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-xs font-medium text-ink-muted">
            Listing Type
            <Select
              value={submissionType}
              onChange={(e) => setSubmissionType(e.target.value)}
              className="mt-1 w-full"
            >
              <option value="mcp">MCP Server</option>
              <option value="skill">Skill</option>
              <option value="plugin">Plugin</option>
              <option value="connector">Connector</option>
              <option value="agent">Agent</option>
              <option value="workflow">Workflow</option>
            </Select>
          </label>

          <label className="block text-xs font-medium text-ink-muted">
            Pricing Model
            <Select
              value={pricingModel}
              onChange={(e) => setPricingModel(e.target.value)}
              className="mt-1 w-full"
            >
              <option value="open_source">Open Source</option>
              <option value="free">Free</option>
              <option value="freemium">Freemium</option>
              <option value="paid">Paid</option>
            </Select>
          </label>
        </div>

        <label className="block text-xs font-medium text-ink-muted">
          Title
          <Input value={title} onChange={(e) => setTitle(e.target.value)} required className="mt-1" />
        </label>

        <label className="block text-xs font-medium text-ink-muted">
          One-line Tagline
          <Input value={tagline} onChange={(e) => setTagline(e.target.value)} required className="mt-1" />
        </label>

        <label className="block text-xs font-medium text-ink-muted">
          HTTPS Source / Repository URL
          <Input
            type="url"
            placeholder="https://github.com/org/repo"
            value={sourceUrl}
            onChange={(e) => setSourceUrl(e.target.value)}
            required
            className="mt-1"
          />
        </label>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-xs font-medium text-ink-muted">
            Category
            <Select
              value={categorySlug}
              onChange={(e) => setCategorySlug(e.target.value)}
              className="mt-1 w-full"
            >
              <option value="mcp-servers">MCP Servers</option>
              <option value="claude-skills">Skills</option>
              <option value="plugins-connectors">Plugins &amp; Connectors</option>
              <option value="autonomous-agents">Agents</option>
              <option value="business-automation">Business Automation</option>
              <option value="creative-production">Creative Production</option>
            </Select>
          </label>

          <label className="block text-xs font-medium text-ink-muted">
            Install Command (Optional)
            <Input
              value={installCommand}
              onChange={(e) => setInstallCommand(e.target.value)}
              placeholder="npx -y @org/mcp-server"
              className="mt-1"
            />
          </label>
        </div>

        <label className="block text-xs font-medium text-ink-muted">
          Technical Description &amp; Evidence
          <Textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            required
            className="mt-1"
          />
        </label>

        {error && <AlertBanner tone="danger">{error}</AlertBanner>}
        {success && <AlertBanner tone="verified">{success}</AlertBanner>}

        <Button type="submit" disabled={busy}>
          {busy ? "Submitting..." : "Submit for Moderation"}
        </Button>
      </form>
    </Card>
  );
}

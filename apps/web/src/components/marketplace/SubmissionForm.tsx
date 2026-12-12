"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, Input, Textarea } from "@/components/ui/primitives";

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
          <label className="block text-xs font-medium text-[#5E5A54]">
            Listing Type
            <select
              value={submissionType}
              onChange={(e) => setSubmissionType(e.target.value)}
              className="mt-1 h-10 w-full rounded-lg border border-[#D8D0BE] bg-[#FFFDF9] px-3 text-sm text-[#1A1918]"
            >
              <option value="mcp">MCP Server</option>
              <option value="skill">Skill</option>
              <option value="plugin">Plugin</option>
              <option value="connector">Connector</option>
              <option value="agent">Agent</option>
              <option value="workflow">Workflow</option>
            </select>
          </label>

          <label className="block text-xs font-medium text-[#5E5A54]">
            Pricing Model
            <select
              value={pricingModel}
              onChange={(e) => setPricingModel(e.target.value)}
              className="mt-1 h-10 w-full rounded-lg border border-[#D8D0BE] bg-[#FFFDF9] px-3 text-sm text-[#1A1918]"
            >
              <option value="open_source">Open Source</option>
              <option value="free">Free</option>
              <option value="freemium">Freemium</option>
              <option value="paid">Paid</option>
            </select>
          </label>
        </div>

        <label className="block text-xs font-medium text-[#5E5A54]">
          Title
          <Input value={title} onChange={(e) => setTitle(e.target.value)} required className="mt-1" />
        </label>

        <label className="block text-xs font-medium text-[#5E5A54]">
          One-line Tagline
          <Input value={tagline} onChange={(e) => setTagline(e.target.value)} required className="mt-1" />
        </label>

        <label className="block text-xs font-medium text-[#5E5A54]">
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
          <label className="block text-xs font-medium text-[#5E5A54]">
            Category
            <select
              value={categorySlug}
              onChange={(e) => setCategorySlug(e.target.value)}
              className="mt-1 h-10 w-full rounded-lg border border-[#D8D0BE] bg-[#FFFDF9] px-3 text-sm text-[#1A1918]"
            >
              <option value="mcp-servers">MCP Servers</option>
              <option value="claude-skills">Skills</option>
              <option value="plugins-connectors">Plugins &amp; Connectors</option>
              <option value="autonomous-agents">Agents</option>
              <option value="business-automation">Business Automation</option>
              <option value="creative-production">Creative Production</option>
            </select>
          </label>

          <label className="block text-xs font-medium text-[#5E5A54]">
            Install Command (Optional)
            <Input
              value={installCommand}
              onChange={(e) => setInstallCommand(e.target.value)}
              placeholder="npx -y @org/mcp-server"
              className="mt-1"
            />
          </label>
        </div>

        <label className="block text-xs font-medium text-[#5E5A54]">
          Technical Description &amp; Evidence
          <Textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            required
            className="mt-1"
          />
        </label>

        {error && (
          <p className="rounded-lg border border-[#E8C5BB] bg-[#F7EAE6] p-3 text-xs text-[#9E3D26]">
            {error}
          </p>
        )}
        {success && (
          <p className="rounded-lg border border-[#C5E0CF] bg-[#EAF4EE] p-3 text-xs text-[#265B3F]">
            {success}
          </p>
        )}

        <Button type="submit" disabled={busy}>
          {busy ? "Submitting..." : "Submit for Moderation"}
        </Button>
      </form>
    </Card>
  );
}

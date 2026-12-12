"use client";

import { useState } from "react";
import Link from "next/link";
import { Bookmark, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export function VideoDetailInteractions({
  videoId,
  initialBookmarked,
  initialCompleted,
  isAuthenticated,
}: {
  videoId: string;
  initialBookmarked: boolean;
  initialCompleted: boolean;
  isAuthenticated: boolean;
}) {
  const [bookmarked, setBookmarked] = useState(initialBookmarked);
  const [completed, setCompleted] = useState(initialCompleted);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function toggleBookmark() {
    if (!isAuthenticated) {
      setMessage("Sign in to bookmark videos.");
      return;
    }
    setBusy(true);
    const res = await fetch("/api/videos/bookmark", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ videoId }),
    });
    const data = await res.json();
    setBusy(false);
    if (res.ok) {
      setBookmarked(Boolean(data.bookmarked));
    } else {
      setMessage(data.error ?? "Could not save bookmark.");
    }
  }

  async function toggleWatched() {
    if (!isAuthenticated) {
      setMessage("Sign in to track watched videos.");
      return;
    }
    setBusy(true);
    const nextPct = completed ? 0 : 100;
    const res = await fetch("/api/videos/progress", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ videoId, progressPercent: nextPct }),
    });
    const data = await res.json();
    setBusy(false);
    if (res.ok) {
      setCompleted(nextPct === 100);
      setMessage(nextPct === 100 ? "Marked video as completed." : "Reset video progress.");
    } else {
      setMessage(data.error ?? "Could not update progress.");
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-3">
        <Button
          type="button"
          variant={bookmarked ? "primary" : "outline"}
          onClick={toggleBookmark}
          disabled={busy}
        >
          <Bookmark className="h-4 w-4" />
          {bookmarked ? "Bookmarked" : "Bookmark Video"}
        </Button>

        <Button
          type="button"
          variant={completed ? "secondary" : "outline"}
          onClick={toggleWatched}
          disabled={busy}
        >
          <CheckCircle2 className="h-4 w-4 text-verified" aria-hidden="true" />
          {completed ? "Completed" : "Mark Watched"}
        </Button>

        {!isAuthenticated && (
          <span className="text-xs text-ink-muted">
            <Link href="/auth/signin" className="text-accent-text underline">
              Sign in
            </Link>{" "}
            to save bookmarks &amp; watch progress.
          </span>
        )}
      </div>
      {message && <p className="text-xs text-ink-muted">{message}</p>}
    </div>
  );
}

"use client";

import { useState } from "react";
import Link from "next/link";
import { Bookmark, Flag, MessageSquare, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AlertBanner, Card, Input, Select, Textarea } from "@/components/ui/primitives";

export function ToolDetailInteractions({
  toolId,
  initialBookmarked,
  isAuthenticated,
  reviewsList,
  commentsList,
}: {
  toolId: string;
  initialBookmarked: boolean;
  isAuthenticated: boolean;
  reviewsList: Array<{
    id: string;
    title: string;
    body: string;
    pros: string | null;
    cons: string | null;
    authorName: string;
    authorUsername: string;
    createdAt: string;
  }>;
  commentsList: Array<{
    id: string;
    body: string;
    authorName: string;
    authorUsername: string;
    createdAt: string;
  }>;
}) {
  const [bookmarked, setBookmarked] = useState(initialBookmarked);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [score, setScore] = useState(5);
  const [reviewTitle, setReviewTitle] = useState("");
  const [reviewBody, setReviewBody] = useState("");
  const [commentBody, setCommentBody] = useState("");
  const [busy, setBusy] = useState(false);

  async function toggleBookmark() {
    if (!isAuthenticated) {
      setStatusMsg("Sign in to save bookmarks.");
      return;
    }
    setBusy(true);
    setStatusMsg(null);
    try {
      const res = await fetch("/api/bookmarks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetType: "tool", toolId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Bookmark failed");
      setBookmarked(Boolean(data.bookmarked));
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : "Failed to update bookmark.");
    } finally {
      setBusy(false);
    }
  }

  async function submitReview(e: React.FormEvent) {
    e.preventDefault();
    if (!isAuthenticated) return;
    setBusy(true);
    setStatusMsg(null);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ toolId, score, title: reviewTitle, body: reviewBody }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Review failed");
      setReviewTitle("");
      setReviewBody("");
      setStatusMsg(
        data.updated
          ? "Your existing review was updated. Refresh to see updated aggregate."
          : "Review published. Refresh to see updated aggregate.",
      );
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : "Failed to submit review.");
    } finally {
      setBusy(false);
    }
  }

  async function submitComment(e: React.FormEvent) {
    e.preventDefault();
    if (!isAuthenticated) return;
    setBusy(true);
    setStatusMsg(null);
    try {
      const res = await fetch("/api/comments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetType: "tool", toolId, body: commentBody }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Comment failed");
      setCommentBody("");
      setStatusMsg("Comment posted.");
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : "Failed to post comment.");
    } finally {
      setBusy(false);
    }
  }

  async function reportComment(commentId: string) {
    if (!isAuthenticated) {
      setStatusMsg("Sign in to report inappropriate content.");
      return;
    }
    const res = await fetch("/api/reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ commentId, reason: "Flagged for moderator review" }),
    });
    if (res.ok) {
      setStatusMsg("Comment flagged for moderator review.");
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center gap-3">
        <Button
          type="button"
          variant={bookmarked ? "primary" : "outline"}
          onClick={toggleBookmark}
          disabled={busy}
        >
          <Bookmark className="h-4 w-4" />
          {bookmarked ? "Bookmarked" : "Bookmark Tool"}
        </Button>
        {!isAuthenticated && (
          <span className="text-xs text-ink-muted">
            <Link href="/auth/signin" className="font-medium text-accent-text underline">
              Sign in
            </Link>{" "}
            to bookmark, rate, review, or comment.
          </span>
        )}
      </div>

      {statusMsg && <AlertBanner tone="info">{statusMsg}</AlertBanner>}

      {/* Reviews */}
      <section className="space-y-4">
        <h2 className="font-editorial text-2xl font-semibold text-ink">
          Community Reviews ({reviewsList.length})
        </h2>

        {isAuthenticated && (
          <Card className="p-5">
            <form onSubmit={submitReview} className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-ink">Write a review</span>
                <label className="flex items-center gap-2 text-xs text-ink-muted">
                  Rating:
                  <Select
                    value={String(score)}
                    onChange={(e) => setScore(Number(e.target.value))}
                    className="h-9 px-2 py-1"
                  >
                    {[5, 4, 3, 2, 1].map((n) => (
                      <option key={n} value={n}>
                        {n} / 5
                      </option>
                    ))}
                  </Select>
                </label>
              </div>
              <Input
                placeholder="Review headline"
                value={reviewTitle}
                onChange={(e) => setReviewTitle(e.target.value)}
                required
              />
              <Textarea
                placeholder="Share production reliability, setup caveats, or context efficiency notes..."
                value={reviewBody}
                onChange={(e) => setReviewBody(e.target.value)}
                required
              />
              <Button type="submit" disabled={busy}>
                <Star className="h-4 w-4" aria-hidden="true" />
                Submit Rating &amp; Review
              </Button>
            </form>
          </Card>
        )}

        {reviewsList.length === 0 ? (
          <Card className="p-6 text-sm text-ink-muted">
            No published reviews yet. Be the first contributor to evaluate this tool.
          </Card>
        ) : (
          <div className="space-y-3">
            {reviewsList.map((rev) => (
              <Card key={rev.id} className="p-5">
                <div className="flex items-center justify-between">
                  <h3 className="font-medium text-ink">{rev.title}</h3>
                  <Link
                    href={`/community/${rev.authorUsername}`}
                    className="text-xs text-accent-text hover:underline"
                  >
                    @{rev.authorUsername}
                  </Link>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">{rev.body}</p>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* Discussions / Comments */}
      <section className="space-y-4">
        <h2 className="font-editorial text-2xl font-semibold text-ink">
          Discussion ({commentsList.length})
        </h2>

        {isAuthenticated && (
          <form onSubmit={submitComment} className="flex flex-col gap-3 sm:flex-row">
            <Input
              placeholder="Ask a setup question or share a configuration tip..."
              value={commentBody}
              onChange={(e) => setCommentBody(e.target.value)}
              required
            />
            <Button type="submit" variant="secondary" disabled={busy}>
              <MessageSquare className="h-4 w-4" aria-hidden="true" />
              Post Comment
            </Button>
          </form>
        )}

        {commentsList.length === 0 ? (
          <Card className="p-6 text-sm text-ink-muted">
            No comments yet.
          </Card>
        ) : (
          <div className="space-y-3">
            {commentsList.map((c) => (
              <Card key={c.id} className="p-4">
                <div className="flex items-center justify-between text-xs text-ink-subtle">
                  <Link href={`/community/${c.authorUsername}`} className="font-medium text-ink hover:text-accent-text">
                    {c.authorName} (@{c.authorUsername})
                  </Link>
                  <button
                    type="button"
                    onClick={() => reportComment(c.id)}
                    className="inline-flex items-center gap-1 hover:text-danger cursor-pointer"
                  >
                    <Flag className="h-3 w-3" aria-hidden="true" />
                    Report
                  </button>
                </div>
                <p className="mt-2 text-sm text-ink-muted">{c.body}</p>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

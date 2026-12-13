"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertCircle, RefreshCw } from "lucide-react";
import { Card } from "@/components/ui/primitives";

const RELOAD_GUARD_KEY = "atlas-assistant-chunk-reload";

export default function AssistantError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const isChunkError =
    error.name === "ChunkLoadError" ||
    /ChunkLoadError|Loading chunk|MIME type/i.test(error.message ?? "");

  useEffect(() => {
    if (!isChunkError) return;
    try {
      const alreadyReloaded = sessionStorage.getItem(RELOAD_GUARD_KEY);
      if (!alreadyReloaded) {
        sessionStorage.setItem(RELOAD_GUARD_KEY, "1");
        window.location.reload();
      }
    } catch {
      // sessionStorage unavailable
    }
  }, [isChunkError]);

  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
      <Card className="p-6 sm:p-8">
        <div className="flex items-start gap-3">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-danger" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <h1 className="font-editorial text-2xl font-semibold text-ink">
              {isChunkError
                ? "Assistant Bundle Out of Date — Reload Required"
                : "Unable to Load AI Assistant Workspace"}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-ink-muted">
              {isChunkError
                ? "The browser cached an older JavaScript chunk reference after an update. Reloading fetches the latest bundle cleanly."
                : error.message || "An unexpected client error occurred while rendering /assistant."}
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => {
                  try {
                    sessionStorage.removeItem(RELOAD_GUARD_KEY);
                  } catch {
                    // ignore
                  }
                  if (isChunkError) {
                    window.location.reload();
                  } else {
                    reset();
                  }
                }}
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-accent px-4 text-xs font-semibold text-on-accent hover:bg-accent-hover cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                {isChunkError ? "Reload Page" : "Try Again"}
              </button>
              <Link
                href="/discover"
                className="inline-flex h-10 items-center rounded-lg border border-edge bg-surface px-4 text-xs font-medium text-ink hover:bg-surface-hover"
              >
                Browse Marketly Directory
              </Link>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}

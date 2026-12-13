"use client";

import { useState } from "react";
import { safeExternalHref } from "@/lib/resource-links";
import { cn } from "@/lib/utils";

/**
 * Original resource image (thumbnail or publisher avatar) from its source, with
 * graceful fallback to the resource-type icon when no image exists or it fails
 * to load. Only https URLs are used; no referrer is sent to third-party hosts.
 */
export function ResourceImage({
  sources,
  alt,
  fallback,
  className,
}: {
  sources: Array<string | null | undefined>;
  alt: string;
  fallback: React.ReactNode;
  className?: string;
}) {
  const candidates = sources.map((s) => safeExternalHref(s)).filter((s): s is string => Boolean(s));
  const [index, setIndex] = useState(0);
  const src = candidates[index];

  if (!src) {
    return (
      <span className={cn("flex items-center justify-center text-accent-text", className)} aria-hidden="true">
        {fallback}
      </span>
    );
  }
  return (
    // Remote images come from many hosts (GitHub avatars, registry icons); next/image
    // would need every host allow-listed, so a plain lazy <img> is used instead.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setIndex((i) => i + 1)}
      className={cn("object-cover", className)}
    />
  );
}

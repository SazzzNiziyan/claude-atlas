"use client";

import { DropletStarIcon } from "@/components/assistant/DropletStarIcon";
import { cn } from "@/lib/utils";

export function OpenAssistantButton({
  label = "Ask AI Assistant",
  prefillQuery = "",
  variant = "secondary",
  className,
}: {
  label?: string;
  prefillQuery?: string;
  variant?: "primary" | "secondary";
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={() => {
        window.dispatchEvent(
          new CustomEvent("atlas:open-assistant", {
            detail: { initialQuery: prefillQuery },
          }),
        );
      }}
      className={cn(
        "group inline-flex h-10 items-center gap-2 whitespace-nowrap rounded-lg px-4 text-sm font-medium transition-colors cursor-pointer",
        variant === "primary"
          ? "bg-accent text-on-accent hover:bg-accent-hover"
          : "border border-edge-strong bg-elevated text-ink hover:bg-surface-hover",
        className,
      )}
    >
      <DropletStarIcon
        size={16}
        className={variant === "primary" ? "text-on-accent" : "text-accent-text"}
      />
      <span>{label}</span>
    </button>
  );
}

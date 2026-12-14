import Image from "next/image";
import { cn } from "@/lib/utils";

interface BrandLogoProps {
  size?: number;
  showWordmark?: boolean;
  priority?: boolean;
  className?: string;
  wordmarkClassName?: string;
}

/**
 * Official Claude Atlas compass-globe mark and optional editorial wordmark.
 */
export function BrandLogo({
  size = 28,
  showWordmark = true,
  priority = false,
  className,
  wordmarkClassName,
}: BrandLogoProps) {
  return (
    <span className={cn("inline-flex shrink-0 items-center gap-2.5 whitespace-nowrap", className)}>
      <Image
        src="/images/claude-atlas-mark.png"
        alt={showWordmark ? "" : "Claude Atlas"}
        aria-hidden={showWordmark ? true : undefined}
        width={size}
        height={size}
        priority={priority}
        className="shrink-0 object-contain"
      />
      {showWordmark && (
        <span
          className={cn(
            "font-editorial text-lg font-semibold tracking-tight text-ink whitespace-nowrap",
            wordmarkClassName,
          )}
        >
          Claude Atlas
        </span>
      )}
    </span>
  );
}

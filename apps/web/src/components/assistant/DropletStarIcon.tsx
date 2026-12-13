import { cn } from "@/lib/utils";

const RESTING_STAR_PATH =
  "M 12 3.8 C 13.0 9.0 15.0 11.0 20.2 12.0 C 15.0 13.0 13.0 15.0 12.0 20.2 C 11.0 15.0 9.0 13.0 3.8 12.0 C 9.0 11.0 11.0 9.0 12 3.8 Z";

export interface DropletStarIconProps {
  className?: string;
  size?: number;
  interactive?: boolean;
  animated?: boolean;
}

/**
 * Lightweight vector AI Assistant icon that smoothly morphs a falling water
 * droplet into an expanding four-point star with subtle impact ripple and sparkle.
 * Respects `prefers-reduced-motion` and never intercepts pointer events.
 */
export function DropletStarIcon({
  className,
  size = 18,
  interactive = false,
  animated = true,
}: DropletStarIconProps) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "pointer-events-none relative inline-flex shrink-0 items-center justify-center transition-transform duration-200 ease-out group-hover:scale-105 motion-reduce:group-hover:scale-100",
        interactive && "atlas-droplet-star-interactive",
        className,
      )}
      style={{ width: size, height: size }}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="overflow-visible"
      >
        {/* Subtle impact ripple ring */}
        <circle
          cx="12"
          cy="12"
          r="7.5"
          stroke="currentColor"
          strokeWidth="1.25"
          className={cn(
            "opacity-0",
            animated && "atlas-droplet-star-ripple",
          )}
        />

        {/* Core morphing Droplet <-> Four-Point Star path */}
        <path
          d={RESTING_STAR_PATH}
          fill="currentColor"
          className={cn(animated && "atlas-droplet-star-core")}
        />

        {/* Top-right micro-sparkle on star burst */}
        <path
          d="M 19 3.2 L 19.6 4.7 L 21.1 5.3 L 19.6 5.9 L 19 7.4 L 18.4 5.9 L 16.9 5.3 L 18.4 4.7 Z"
          fill="currentColor"
          className={cn(
            "opacity-0",
            animated && "atlas-droplet-star-sparkle",
          )}
        />

        {/* Bottom-left counter micro-sparkle */}
        <path
          d="M 5 17.0 L 5.4 18.1 L 6.5 18.5 L 5.4 18.9 L 5 20.0 L 4.6 18.9 L 3.5 18.5 L 4.6 18.1 Z"
          fill="currentColor"
          className={cn(
            "opacity-0",
            animated && "atlas-droplet-star-sparkle",
          )}
        />
      </svg>
    </span>
  );
}

"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { useReducedMotion } from "motion/react";

const PixelBlast = dynamic(
  () => import("@/components/visuals/PixelBlast/PixelBlast"),
  { ssr: false },
);

export function PixelBlastBackground() {
  const prefersReduced = useReducedMotion();
  const [webGl2Supported, setWebGl2Supported] = useState(false);
  const [isDark, setIsDark] = useState(true);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    try {
      const testCanvas = document.createElement("canvas");
      const gl = testCanvas.getContext("webgl2");
      setWebGl2Supported(Boolean(gl));
      if (gl) {
        gl.getExtension("WEBGL_lose_context")?.loseContext();
      }
    } catch {
      setWebGl2Supported(false);
    }

    const updateTheme = () => {
      setIsDark(document.documentElement.classList.contains("dark"));
    };
    const updateViewport = () => {
      setIsMobile(window.innerWidth < 768);
    };

    updateTheme();
    updateViewport();

    const observer = new MutationObserver(updateTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });
    window.addEventListener("resize", updateViewport, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", updateViewport);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      data-webgl2={webGl2Supported ? "true" : "false"}
      className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl"
    >
      {/* Static fallback preserving homepage hero depth when WebGL2 is unavailable or reduced-motion is active */}
      <div
        className="absolute inset-0"
        style={{
          background: isDark
            ? "radial-gradient(circle at 20% 25%, rgba(137, 106, 189, 0.16), transparent 55%), radial-gradient(circle at 80% 70%, rgba(168, 85, 247, 0.12), transparent 55%)"
            : "radial-gradient(circle at 20% 25%, rgba(137, 106, 189, 0.10), transparent 55%), radial-gradient(circle at 80% 70%, rgba(168, 85, 247, 0.08), transparent 55%)",
        }}
      />

      {webGl2Supported && (
        <PixelBlast
          className="absolute inset-0 h-full w-full"
          style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}
          variant="square"
          pixelSize={isMobile ? 4 : 3}
          color={isDark ? "#9D7CD8" : "#545454"}
          accentColor={isDark ? "#A855F7" : "#211c25"}
          patternScale={2}
          patternDensity={0.5}
          enableRipples={!prefersReduced}
          rippleIntensityScale={0.85}
          speed={prefersReduced ? 0 : 0.45}
          glow={isDark ? 0.35 : 0.2}
          twinkle={prefersReduced ? 0 : 0.2}
          drift={prefersReduced ? 0 : 0.15}
          hoverEffect={prefersReduced ? "none" : "reveal"}
          edgeFade={0.04}
          lightMode={!isDark}
          dpr={isMobile ? 1.25 : 1.75}
          intro={!prefersReduced}
        />
      )}

      {/* Readability scrim over canvas */}
      <div className="absolute inset-0 bg-surface/65 dark:bg-surface/70" />
    </div>
  );
}

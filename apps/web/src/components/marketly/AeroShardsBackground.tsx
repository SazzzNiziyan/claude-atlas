"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { useReducedMotion } from "motion/react";

const AeroShards = dynamic(
  () => import("@/components/marketly/AeroShards/AeroShards"),
  { ssr: false },
);

export function AeroShardsBackground() {
  const prefersReduced = useReducedMotion();
  const [webGpuReady, setWebGpuReady] = useState(false);
  const [gpuFailed, setGpuFailed] = useState(false);
  const [isDark, setIsDark] = useState(true);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const checkAdapter = async () => {
      if (typeof navigator === "undefined" || !("gpu" in navigator)) return;
      try {
        const gpu = (navigator as Navigator & { gpu?: { requestAdapter: () => Promise<unknown> } })
          .gpu;
        const adapter = await gpu?.requestAdapter();
        if (!cancelled && adapter) {
          setWebGpuReady(true);
        }
      } catch {
        if (!cancelled) setWebGpuReady(false);
      }
    };
    void checkAdapter();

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
      cancelled = true;
      observer.disconnect();
      window.removeEventListener("resize", updateViewport);
    };
  }, []);

  const showWebGpu = webGpuReady && !gpuFailed;

  return (
    <div
      aria-hidden="true"
      data-webgpu-ready={showWebGpu ? "true" : "false"}
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      {/* Consistent theme-aware static dotted-grid + radial glow fallback */}
      <div
        className="absolute inset-0 opacity-70 dark:opacity-60"
        style={{
          backgroundImage:
            "radial-gradient(color-mix(in srgb, var(--border-strong) 55%, transparent) 1px, transparent 1px)",
          backgroundSize: "24px 24px",
        }}
      />

      {showWebGpu && (
        <AeroShards
          shardColor={isDark ? "#4A3B35" : "#C9B4AA"}
          accentColor={isDark ? "#D97757" : "#B95032"}
          backgroundColor="transparent"
          lightMode={!isDark}
          placement="full"
          material="glass"
          markers="dots"
          count={isMobile ? 450 : 800}
          speed={0.5}
          glow={0.22}
          depthOfField={0.75}
          vignette={0.4}
          mouseInteraction={!prefersReduced}
          pulseOnClick={false}
          holdToGather={false}
          paused={Boolean(prefersReduced)}
          intro={!prefersReduced}
          dpr={isMobile ? 1.25 : 1.75}
          onError={() => setGpuFailed(true)}
        />
      )}

      {/* Restrained vignette & readability scrim */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse at center, transparent 45%, var(--bg-canvas) 100%)",
        }}
      />
    </div>
  );
}

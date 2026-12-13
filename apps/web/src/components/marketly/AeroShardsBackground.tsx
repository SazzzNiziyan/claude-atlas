"use client";

import { useEffect, useState, type ComponentType } from "react";
import type { AeroShardsProps } from "@/components/marketly/AeroShards/AeroShards";

export function AeroShardsBackground() {
  const [AeroShardsComponent, setAeroShardsComponent] =
    useState<ComponentType<AeroShardsProps> | null>(null);
  const [gpuFailed, setGpuFailed] = useState(false);
  const [errorDetail, setErrorDetail] = useState<string | null>(null);
  const [prefersReduced, setPrefersReduced] = useState(false);
  const [isDark, setIsDark] = useState(true);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const motionQuery = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    const updateMotion = () => {
      setPrefersReduced(Boolean(motionQuery?.matches));
    };
    updateMotion();
    motionQuery?.addEventListener?.("change", updateMotion);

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

    const initWebGpuBackground = async () => {
      if (typeof navigator === "undefined" || !("gpu" in navigator)) return;
      try {
        const gpu = (navigator as Navigator & { gpu?: { requestAdapter: () => Promise<unknown> } })
          .gpu;
        const adapter = await gpu?.requestAdapter();
        if (cancelled || !adapter) return;

        // Dynamically load AeroShards + vgpu only when WebGPU is actually supported,
        // without React.lazy so React never throws internal SuspenseException (#460).
        const mod = await import("@/components/marketly/AeroShards/AeroShards");
        if (!cancelled) {
          setAeroShardsComponent(() => mod.default);
        }
      } catch (err) {
        if (!cancelled) {
          const message = err instanceof Error ? err.message : String(err);
          console.warn("[AeroShardsBackground] Falling back to static grid:", message);
          setErrorDetail(message);
          setGpuFailed(true);
        }
      }
    };
    void initWebGpuBackground();

    return () => {
      cancelled = true;
      motionQuery?.removeEventListener?.("change", updateMotion);
      observer.disconnect();
      window.removeEventListener("resize", updateViewport);
    };
  }, []);

  const showWebGpu = Boolean(AeroShardsComponent) && !gpuFailed;

  return (
    <div
      aria-hidden="true"
      data-webgpu-ready={showWebGpu ? "true" : "false"}
      data-webgpu-error={errorDetail ?? undefined}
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

      {showWebGpu && AeroShardsComponent && (
        <AeroShardsComponent
          className="h-full w-full"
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
          paused={prefersReduced}
          intro={!prefersReduced}
          dpr={isMobile ? 1.25 : 1.75}
          onError={(err) => {
            const message = err instanceof Error ? err.message : String(err);
            console.warn("[AeroShards] WebGPU initialization failed, using fallback:", message);
            setErrorDetail(message);
            setGpuFailed(true);
          }}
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

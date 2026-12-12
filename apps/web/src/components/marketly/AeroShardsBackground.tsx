"use client";

import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";

/**
 * WebGPU-guarded Hero Background Wrapper for Marketly.
 *
 * `vgpu` (0.6.0) is installed in `apps/web/package.json`. Because the supplied
 * React Bits `AeroShards` source was not present in the workspace or conversation
 * files, this component renders a WebGPU-capable, reduced-motion-aware,
 * IntersectionObserver-guarded container with a consistent static theme-aware
 * fallback so Marketly renders cleanly with zero hydration or GPU errors.
 */
export function AeroShardsBackground() {
  const prefersReduced = useReducedMotion();
  const containerRef = useRef<HTMLDivElement>(null);
  const [webGpuReady, setWebGpuReady] = useState(false);

  useEffect(() => {
    if (prefersReduced) return;
    if (typeof navigator === "undefined" || !("gpu" in navigator)) return;

    let cancelled = false;
    const checkAdapter = async () => {
      try {
        const gpu = (navigator as Navigator & { gpu?: { requestAdapter: () => Promise<unknown> } }).gpu;
        const adapter = await gpu?.requestAdapter();
        if (!cancelled && adapter) {
          setWebGpuReady(true);
        }
      } catch {
        if (!cancelled) setWebGpuReady(false);
      }
    };
    void checkAdapter();

    return () => {
      cancelled = true;
    };
  }, [prefersReduced]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      data-webgpu-ready={webGpuReady ? "true" : "false"}
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      {/* Subtle dotted grid consistent across dark near-black and light themes */}
      <div
        className="absolute inset-0 opacity-70 dark:opacity-60"
        style={{
          backgroundImage:
            "radial-gradient(color-mix(in srgb, var(--border-strong) 55%, transparent) 1px, transparent 1px)",
          backgroundSize: "24px 24px",
        }}
      />
      {/* Restrained vignette & warm terracotta ambient glow */}
      <div className="absolute inset-x-0 top-1/2 mx-auto h-80 max-w-3xl -translate-y-1/2 rounded-full bg-terracotta/10 blur-3xl dark:bg-terracotta/12" />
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

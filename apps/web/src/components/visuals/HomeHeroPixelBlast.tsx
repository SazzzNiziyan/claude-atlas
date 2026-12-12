"use client";

import dynamic from "next/dynamic";

const PixelBlastBackground = dynamic(
  () =>
    import("@/components/visuals/PixelBlastBackground").then(
      (mod) => mod.PixelBlastBackground,
    ),
  { ssr: false },
);

export function HomeHeroPixelBlast() {
  return <PixelBlastBackground />;
}

import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Claude Atlas — Discover. Learn. Build. Automate.",
    short_name: "Claude Atlas",
    description:
      "Independent educational ecosystem, verified MCP & tool directory, and GenAI engineering platform for mastering Claude capabilities.",
    start_url: "/",
    display: "standalone",
    background_color: "#111111",
    theme_color: "#111111",
    icons: [
      {
        src: "/icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}

import * as React from "react";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import manifest from "@/app/manifest";
import { SiteFooter } from "@/components/layout/SiteFooter";
import {
  buildMetadata,
  getDefaultOgImage,
  getSiteUrl,
  PRODUCTION_SITE_URL,
} from "@/lib/seo";

(globalThis as unknown as { React?: typeof React }).React = React;

vi.mock("next/link", () => ({
  default: function MockLink({
    href,
    children,
    ...rest
  }: {
    href: string;
    children: React.ReactNode;
  }) {
    return React.createElement("a", { href, ...rest }, children);
  },
}));

vi.mock("next/image", () => ({
  default: function MockImage({
    src,
    alt,
    width,
    height,
    className,
  }: {
    src: string;
    alt: string;
    width?: number;
    height?: number;
    className?: string;
  }) {
    return React.createElement("img", { src, alt, width, height, className });
  },
}));

const PUBLIC_ROOT = path.resolve(process.cwd(), "public");

describe("Branding assets, Open Graph metadata, and social links", () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it("includes all required logo, icon, and 1200x630 og-image assets", () => {
    for (const rel of [
      "images/claude-atlas-logo.jpg",
      "images/claude-atlas-mark.png",
      "og-image.png",
      "favicon.ico",
      "apple-touch-icon.png",
      "icon-192.png",
      "icon-512.png",
    ]) {
      expect(existsSync(path.join(PUBLIC_ROOT, rel))).toBe(true);
    }

    const ogBytes = readFileSync(path.join(PUBLIC_ROOT, "og-image.png"));
    // PNG signature + IHDR width/height at bytes 16..24
    expect(ogBytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))).toBe(
      true,
    );
    expect(ogBytes.readUInt32BE(16)).toBe(1200);
    expect(ogBytes.readUInt32BE(20)).toBe(630);
  });

  it("uses production Render URL by default and never leaks localhost in production", () => {
    delete process.env.NEXT_PUBLIC_SITE_URL;
    delete process.env.SITE_URL;
    expect(getSiteUrl()).toBe(PRODUCTION_SITE_URL);

    vi.stubEnv("NODE_ENV", "production");
    process.env.NEXT_PUBLIC_SITE_URL = "http://localhost:3000";
    expect(getSiteUrl()).toBe(PRODUCTION_SITE_URL);
  });

  it("builds complete Open Graph and Twitter metadata with 1200x630 image", () => {
    delete process.env.NEXT_PUBLIC_SITE_URL;
    delete process.env.SITE_URL;

    const meta = buildMetadata({
      title: "Learn Hub — Claude Atlas",
      description: "Courses and paths",
      path: "/learn",
    });

    const ogImage = getDefaultOgImage("Learn Hub — Claude Atlas");
    expect(ogImage.url).toBe("https://claude-atlas-web.onrender.com/og-image.png");
    expect(ogImage.width).toBe(1200);
    expect(ogImage.height).toBe(630);

    expect(meta.alternates?.canonical).toBe("https://claude-atlas-web.onrender.com/learn");
    expect(meta.openGraph).toMatchObject({
      type: "website",
      siteName: "Claude Atlas",
      url: "https://claude-atlas-web.onrender.com/learn",
      images: [ogImage],
    });
    expect(meta.twitter).toMatchObject({
      card: "summary_large_image",
      title: "Learn Hub — Claude Atlas",
      description: "Courses and paths",
    });
  });

  it("exposes PWA manifest with 192 and 512 icons", () => {
    const m = manifest();
    expect(m.name).toContain("Claude Atlas");
    expect(m.icons).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ src: "/icon-192.png", sizes: "192x192" }),
        expect.objectContaining({ src: "/icon-512.png", sizes: "512x512" }),
      ]),
    );
  });

  it("renders official BrandLogo and creator X / LinkedIn links in SiteFooter", () => {
    const html = renderToStaticMarkup(React.createElement(SiteFooter));
    expect(html).toContain("/images/claude-atlas-mark.png");
    expect(html).toContain('href="https://x.com/sazzz_niziyan"');
    expect(html).toContain('href="https://www.linkedin.com/in/sajal1806"');
    expect(html).toContain('rel="noopener noreferrer"');
    expect(html).toContain('target="_blank"');
  });
});

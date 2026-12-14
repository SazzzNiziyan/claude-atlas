import type { Metadata } from "next";
import { Inter, JetBrains_Mono, Newsreader } from "next/font/google";
import { getSession } from "@/lib/session";
import { FloatingAssistantWidget } from "@/components/assistant/FloatingAssistantWidget";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { ThemeProvider } from "@/components/theme/ThemeProvider";
import {
  buildOrganizationJsonLd,
  buildWebSiteJsonLd,
  getDefaultOgImage,
  getSiteUrl,
  serializeJsonLd,
} from "@/lib/seo";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-sans" });
const newsreader = Newsreader({
  subsets: ["latin"],
  variable: "--font-serif",
  weight: ["400", "500", "600", "700"],
});
const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
});

const rootOgImage = getDefaultOgImage();

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  applicationName: "Claude Atlas",
  title: {
    default: "Claude Atlas — Discover. Learn. Build. Automate.",
    template: "%s",
  },
  description:
    "Independent educational ecosystem, verified MCP & tool directory, and GenAI engineering platform for mastering Claude capabilities.",
  alternates: {
    canonical: "/",
  },
  robots: {
    index: true,
    follow: true,
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/icon-192.png", type: "image/png", sizes: "192x192" },
      { url: "/icon-512.png", type: "image/png", sizes: "512x512" },
    ],
    apple: [{ url: "/apple-touch-icon.png", type: "image/png", sizes: "180x180" }],
    shortcut: ["/favicon.ico"],
  },
  openGraph: {
    title: "Claude Atlas — Discover. Learn. Build. Automate.",
    description:
      "Independent educational ecosystem, verified MCP & tool directory, and GenAI engineering platform for mastering Claude capabilities.",
    url: getSiteUrl(),
    siteName: "Claude Atlas",
    type: "website",
    images: [rootOgImage],
  },
  twitter: {
    card: "summary_large_image",
    title: "Claude Atlas — Discover. Learn. Build. Automate.",
    description:
      "Independent educational ecosystem, verified MCP & tool directory, and GenAI engineering platform for mastering Claude capabilities.",
    images: [{ url: rootOgImage.url, alt: rootOgImage.alt }],
  },
};

const THEME_INIT_SCRIPT = `
(function(){
  try {
    var stored = localStorage.getItem('atlas-theme');
    var pref = (stored === 'light' || stored === 'dark' || stored === 'system') ? stored : 'system';
    var sysDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    var isDark = pref === 'dark' || (pref === 'system' && sysDark);
    var root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
      root.style.colorScheme = 'dark';
    } else {
      root.classList.remove('dark');
      root.style.colorScheme = 'light';
    }
    root.dataset.themePref = pref;
  } catch(e) {}
})();
`;

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await getSession();

  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${inter.variable} ${newsreader.variable} ${jetbrainsMono.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(buildOrganizationJsonLd()) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(buildWebSiteJsonLd()) }}
        />
      </head>
      <body className="min-h-screen flex flex-col bg-canvas text-ink antialiased overflow-x-hidden">
        <ThemeProvider isAuthenticated={Boolean(session?.user?.id)}>
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[80] focus:rounded-lg focus:bg-accent focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-on-accent focus:shadow-lg"
          >
            Skip to main content
          </a>
          <SiteHeader />
          <main id="main-content" className="flex-1">
            {children}
          </main>
          <SiteFooter />
          <FloatingAssistantWidget />
        </ThemeProvider>
      </body>
    </html>
  );
}

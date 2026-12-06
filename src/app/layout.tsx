import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@fontsource-variable/archivo/wdth.css";
import "./globals.css";
import { AppProvider } from "@/components/AppProvider";
import { BottomNav, TopBar } from "@/components/BottomNav";
import { RegisterSW } from "@/components/RegisterSW";

export const metadata: Metadata = {
  title: "Morning Ice Picks",
  description: "Daily NHL-first parlay picks, refreshed every morning at 7:30 AM. Informational only.",
  manifest: "/manifest.json",
  applicationName: "Morning Ice Picks",
  appleWebApp: { capable: true, title: "Ice Picks", statusBarStyle: "black-translucent" },
  icons: {
    icon: [{ url: "/icons/favicon-32.png", sizes: "32x32", type: "image/png" }],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
  formatDetection: { telephone: false },
};

// Zooming stays enabled (no maximum-scale) for accessibility.
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f3f6fa" },
    { media: "(prefers-color-scheme: dark)", color: "#08101e" },
  ],
};

// Applies the saved theme and text size before first paint to avoid a flash.
const INIT_SCRIPT = `(function(){try{var p=JSON.parse(localStorage.getItem('mip:prefs:v1')||'{}');var r=document.documentElement;if(p.theme==='light'||p.theme==='dark')r.setAttribute('data-theme',p.theme);if(p.textScale)r.style.fontSize=p.textScale+'%';}catch(e){}})();`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: INIT_SCRIPT }} />
      </head>
      <body>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded focus:bg-ink focus:px-4 focus:py-3 focus:font-semibold focus:text-bg"
        >
          Skip to content
        </a>
        <AppProvider>
          <RegisterSW />
          <TopBar />
          <main id="main" className="mx-auto w-full max-w-page px-4 pb-8 pt-3 md:px-6 md:pt-8">
            {children}
          </main>
          <BottomNav />
        </AppProvider>
      </body>
    </html>
  );
}

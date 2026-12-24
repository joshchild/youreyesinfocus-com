import type { Metadata } from "next";
import homepage from "../data/homepage.json";
import GoogleAnalytics from "./components/google-analytics.mjs";
import SiteHeader from "./components/site-header";
import SiteFooter from "./components/site-footer";
import "@fontsource-variable/dm-sans/wght.css";
import "./globals.css";
import "./interior.css";
import "./accents.css";
import { allowIndexing, siteUrl } from "./site";

// The original Google tag routes to GA4 and its linked Ads destination.
const measurementId = "G-L0GGETZXJT";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  // Linked Ads can read document.referrer independently of GA4's page_referrer.
  referrer: "strict-origin",
  robots: { index: allowIndexing, follow: allowIndexing },
  icons: {
    icon: [
      { url: "/favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/favicon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: "/apple-touch-icon.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en-US" id="top">
      <body>
        <SiteHeader navigation={homepage.navigation} />
        {children}
        <SiteFooter />
        <GoogleAnalytics
          siteUrl={siteUrl}
          measurementId={allowIndexing ? measurementId : null}
        />
      </body>
    </html>
  );
}

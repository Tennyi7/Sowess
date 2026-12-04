import type { Metadata } from "next";
import { getPublicSiteOrigin } from "@/lib/seo";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(getPublicSiteOrigin()),
  title: {
    default: "SOWESS BKK — Sow the thought. Wear the truth.",
    template: "%s | SOWESS BKK",
  },
  description:
    "SOWESS BKK official storefront. Minimal Luxury Streetwear blended with Vintage, Retro, and Underground identity.",
  icons: {
    icon: "/brand/sowess-logo-official.jpg",
  },
  openGraph: {
    siteName: "SOWESS BKK",
    title: "SOWESS BKK — Sow the thought. Wear the truth.",
    description:
      "Minimal Luxury Streetwear blended with Vintage, Retro, and Underground identity.",
    images: [{ url: "/brand/sowess-logo-official.jpg", width: 844, height: 360, alt: "SOWESS BKK" }],
    type: "website",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="th" data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=IBM+Plex+Sans+Thai:wght@400;500;600;700&family=Inter:wght@400;500;600&family=Space+Grotesk:wght@500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-white text-[#111111] antialiased">{children}</body>
    </html>
  );
}

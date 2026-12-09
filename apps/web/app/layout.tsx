import type { Metadata } from "next";
import { Fraunces, Inter, Playfair_Display, Work_Sans } from "next/font/google";
import { getSiteUrl } from "@/lib/site-url";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-sans" });

// Warm editorial serif used only on the public agency storefront (app/agency/**)
// to give those pages a travel-magazine feel, distinct from TURVENTA's own
// sans-only dashboard/marketing chrome.
const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-display",
  weight: ["500", "600", "700"],
  style: ["normal", "italic"],
});

// Website Studio's curated, licensed font choices (Google Fonts, SIL OFL) —
// kept to a small set on purpose so an agency isn't overwhelmed with
// options. Loaded globally (cheap) and selected per-agency via CSS
// variables in PublicSiteLayout based on their chosen theme.
const playfair = Playfair_Display({ subsets: ["latin"], variable: "--font-playfair", weight: ["600", "700"] });
const workSans = Work_Sans({ subsets: ["latin"], variable: "--font-work-sans", weight: ["400", "500", "600"] });

const defaultTitle = "Turventa — Acenteniz için dijital satış platformu";
const defaultDescription =
  "Turventa ile turlarınızı yayınlayın, online rezervasyon alın ve müşterilerinizi tek bir yerden yönetin.";

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: {
    default: defaultTitle,
    template: "%s — Turventa",
  },
  description: defaultDescription,
  openGraph: {
    type: "website",
    locale: "tr_TR",
    siteName: "Turventa",
    title: defaultTitle,
    description: defaultDescription,
  },
  twitter: {
    card: "summary_large_image",
    title: defaultTitle,
    description: defaultDescription,
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr" className={`${inter.variable} ${fraunces.variable} ${playfair.variable} ${workSans.variable}`}>
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}

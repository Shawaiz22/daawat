import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const appUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : process.env.VERCEL_URL
  ? `https://${process.env.VERCEL_URL}`
  : "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: "Daawat",
    template: "%s | Daawat",
  },
  description:
    "Host a private party, invite with a WhatsApp link, check guests in with a QR pass, and keep the photos.",
  openGraph: {
    title: "Daawat",
    description:
      "Host a private party, invite with a WhatsApp link, check guests in with a QR pass, and keep the photos.",
    siteName: "Daawat",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Daawat",
    description:
      "Host a private party, invite with a WhatsApp link, check guests in with a QR pass, and keep the photos.",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}

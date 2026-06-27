import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Providers } from "@/lib/providers";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "RailX - Next Generation Railway Booking",
  description:
    "Experience next-generation train booking with real-time tracking, intelligent seat selection, and instant confirmations. Book trains across India with RailX.",
  keywords: [
    "train booking",
    "railway reservation",
    "Indian railways",
    "RailX",
    "train tickets",
    "IRCTC alternative",
  ],
  authors: [{ name: "RailX Team" }],
  openGraph: {
    title: "RailX - Next Generation Railway Booking",
    description:
      "Book trains across India with real-time tracking and intelligent seat selection.",
    siteName: "RailX",
    type: "website",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0a1a" },
  ],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning className={inter.variable}>
      <body className={`${inter.className} antialiased`}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}

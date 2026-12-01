import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { SerwistProvider } from "@serwist/turbopack/react";
import { OutboxSync } from "@/components/outbox-sync";
import { INSTALL_CATCHER_SCRIPT } from "@/components/install-prompt";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-sans",
  subsets: ["latin", "latin-ext"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: { default: "Daily Spark", template: "%s · Daily Spark" },
  description: "A short, finite daily feed of things worth knowing.",
  applicationName: "Daily Spark",
  appleWebApp: {
    capable: true,
    title: "Spark",
    statusBarStyle: "default",
  },
  icons: {
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0a0a" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: INSTALL_CATCHER_SCRIPT }} />
      </head>
      <body className="flex min-h-dvh flex-col">
        {/* Service worker only in production builds: dev caching just gets in the way. */}
        <SerwistProvider swUrl="/sw.js" disable={process.env.NODE_ENV === "development"}>
          {children}
          <OutboxSync />
        </SerwistProvider>
      </body>
    </html>
  );
}

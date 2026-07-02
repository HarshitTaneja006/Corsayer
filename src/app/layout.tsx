import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as SonnerToaster } from "@/components/ui/sonner";
import { ThemeProvider } from "@/components/theme-provider";
import { AppShell } from "@/components/app-shell";
import { QueryProvider } from "@/components/query-provider";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Corsayer — Pirate Streaming, Liberated",
  description: "Corsayer is a self-hosted streaming aggregator that liberates movies and TV from siloed services. Multi-server playback, debrid integration, and immortal self-hosted scrapers.",
  keywords: ["Corsayer", "streaming", "debrid", "real-debrid", "tmdb", "vidlink", "apiplayer"],
  authors: [{ name: "Corsayer" }],
  applicationName: "Corsayer",
  icons: {
    icon: "/logo.svg",
  },
  openGraph: {
    title: "Corsayer — Pirate Streaming, Liberated",
    description: "Multi-server streaming with debrid integration and immortal self-hosted scrapers.",
    siteName: "Corsayer",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Corsayer",
    description: "Pirate streaming, liberated.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground min-h-screen flex flex-col`}
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem={false}
          disableTransitionOnChange
        >
          <QueryProvider>
            <AppShell>{children}</AppShell>
            <Toaster />
            <SonnerToaster position="bottom-right" theme="dark" />
          </QueryProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}

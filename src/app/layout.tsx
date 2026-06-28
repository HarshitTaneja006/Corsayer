import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as SonnerToaster } from "@/components/ui/sonner";
import { ThemeProvider } from "@/components/theme-provider";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Corsair — Self-Hosted Streaming Console",
  description:
    "Corsair is a self-hostable, console-style streaming application. Aggregate embed providers, open-source scrapers, and your own debrid accounts in one cinematic interface.",
  keywords: [
    "Corsair",
    "streaming",
    "debrid",
    "real-debrid",
    "media console",
    "TMDB",
    "self-hosted",
  ],
  authors: [{ name: "Corsair" }],
  icons: {
    icon: "/logo.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning className="dark">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
      >
        <ThemeProvider>{children}</ThemeProvider>
        <Toaster />
        <SonnerToaster />
      </body>
    </html>
  );
}

import type { Metadata } from "next";
import { Geist, Geist_Mono, Space_Grotesk } from "next/font/google";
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

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Corsayer | Self-Hosted Media Center",
  description: "Corsayer is an open-source, self-hosted media center and discovery platform. Browse movies and TV shows with TMDB metadata, manage your watchlist, and connect your own streaming sources for a unified viewing experience.",
  keywords: ["Corsayer", "media center", "self-hosted", "streaming dashboard", "TMDB", "open source", "watch tracker", "media discovery"],
  authors: [{ name: "Corsayer" }],
  applicationName: "Corsayer",
  icons: {
    icon: "/logo.svg",
  },
  openGraph: {
    title: "Corsayer | Self-Hosted Media Center",
    description: "An open-source media center for discovering, tracking, and watching movies and TV shows.",
    siteName: "Corsayer",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Corsayer",
    description: "Self-hosted media center & discovery platform.",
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
        className={`${geistSans.variable} ${geistMono.variable} ${spaceGrotesk.variable} antialiased bg-background text-foreground min-h-screen flex flex-col`}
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

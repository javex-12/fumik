import type { Metadata, Viewport } from "next";
import { Inter, Space_Grotesk, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { RealtimeProvider } from "@/lib/realtime";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const spaceGrotesk = Space_Grotesk({ subsets: ["latin"], variable: "--font-space-grotesk" });
const jetbrainsMono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains-mono" });

export const metadata: Metadata = {
  title: "Fumik — Play Real Games Together",
  description:
    "Fast, browser-based multiplayer gaming lounge. Play Chess, Connect 4, Checkers, Canvas Scribble, Brain War, and instant arcade classics right inside Fumik.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#090b10",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${spaceGrotesk.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <body className="min-h-screen bg-[#090b10] text-slate-50 antialiased selection:bg-emerald-500/30">
        <RealtimeProvider>{children}</RealtimeProvider>
      </body>
    </html>
  );
}

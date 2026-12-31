import type { Metadata, Viewport } from "next";
import { Fredoka, Nunito } from "next/font/google";
import { GraphicsModeAttribute } from "@/components/graphics-mode";
import { InstallHint } from "@/components/install-hint";
import "./globals.css";

const nunito = Nunito({ subsets: ["latin"], variable: "--font-nunito" });
const fredoka = Fredoka({ subsets: ["latin"], variable: "--font-fredoka" });

export const metadata: Metadata = {
  title: { default: "Focus Portal", template: "%s | Focus Portal" },
  description:
    "A focus timer for studying alone or in live rooms with friends, with AI flashcards and quizzes from your notes.",
  manifest: "/manifest.json",
  icons: {
    icon: "/icons/icon-192.png",
    apple: "/icons/apple-touch-icon.png",
  },
  appleWebApp: {
    capable: true,
    title: "Focus Portal",
    statusBarStyle: "black-translucent",
  },
  // Next.js only emits the unprefixed tag, which older iOS versions ignore.
  other: { "apple-mobile-web-app-capable": "yes" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffe3bd" },
    { media: "(prefers-color-scheme: dark)", color: "#6e352b" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${nunito.variable} ${fredoka.variable} h-full antialiased`}
    >
      <body className="flex min-h-dvh flex-col pt-[env(safe-area-inset-top)] pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] font-sans">
        <GraphicsModeAttribute />
        <InstallHint />
        {children}
      </body>
    </html>
  );
}

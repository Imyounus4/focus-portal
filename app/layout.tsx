import type { Metadata, Viewport } from "next";
import { InstallHint } from "@/components/install-hint";
import { getSiteUrl } from "@/lib/site-url";
import "./globals.css";

const title = "Focus Portal: study together in live focus rooms";
const description =
  "Study together in live focus rooms and get clean AI recaps of every session.";

export const metadata: Metadata = {
  metadataBase: getSiteUrl(),
  title: { default: title, template: "%s | Focus Portal" },
  description,
  // The preview image comes from app/opengraph-image.png.
  openGraph: { type: "website", siteName: "Focus Portal", title, description },
  twitter: { card: "summary_large_image", title, description },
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
  themeColor: "#0b0d10",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="flex min-h-dvh flex-col pt-[env(safe-area-inset-top)] pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] font-sans">
        <InstallHint />
        {children}
      </body>
    </html>
  );
}

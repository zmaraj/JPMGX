import type { Metadata, Viewport } from "next";
import "@fontsource-variable/dm-sans";
import "@fontsource-variable/inter";
import "@fontsource-variable/source-serif-4";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "AGX Technologies — Computational intelligence for engineering",
    template: "%s · AGX Technologies",
  },
  description:
    "AGX Technologies brings mathematics, engineering and computational intelligence together to solve real-world challenges.",
};

export const viewport: Viewport = {
  themeColor: "#10243a",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        {/* Reveal animations are an enhancement. Without JavaScript nothing is hidden. */}
        <noscript>
          <style>{`[data-reveal]{opacity:1 !important;transform:none !important;animation:none !important}`}</style>
        </noscript>
      </head>
      <body className="min-h-screen">{children}</body>
    </html>
  );
}

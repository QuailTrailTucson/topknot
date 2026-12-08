import type { Metadata, Viewport } from "next";
// Fonts are bundled with the app (no call to Google at load time)
import "@fontsource/oswald/500.css";
import "@fontsource/oswald/600.css";
import "@fontsource/alfa-slab-one/400.css";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Topknot", template: "%s · Topknot" },
  description: "Simple CRM for trades and home-service shops. Every price listed. Month to month.",
  applicationName: "Topknot",
  appleWebApp: { capable: true, title: "Topknot", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#1b2a41",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full">{children}</body>
    </html>
  );
}

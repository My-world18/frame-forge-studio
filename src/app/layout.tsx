import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "FrameForge Studio — Make something worth watching",
  description: "Turn a passing thought into a frame-by-frame video vision with FrameForge Studio.",
  applicationName: "FrameForge Studio",
  manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = { themeColor: "#101114", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}

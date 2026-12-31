import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";

// The latin files from Google Fonts (both under the SIL Open Font License). next/font/google
// would also add hundreds of CSS rules for the Japanese characters, which we don't use.
const dela = localFont({
  variable: "--font-dela",
  src: "./fonts/dela-gothic-one-latin.woff2",
  weight: "400",
});

const zen = localFont({
  variable: "--font-zen",
  src: [
    { path: "./fonts/zen-kaku-gothic-new-latin-700.woff2", weight: "700" },
    { path: "./fonts/zen-kaku-gothic-new-latin-900.woff2", weight: "900" },
  ],
});

export const metadata: Metadata = {
  title: "Anime Signs",
  description: "Anime hand signs, recognised through your camera.",
};

export const viewport: Viewport = {
  // Fill the whole screen; the controls keep clear of the notch and home bar themselves.
  viewportFit: "cover",
  themeColor: "#111111",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${dela.variable} ${zen.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}

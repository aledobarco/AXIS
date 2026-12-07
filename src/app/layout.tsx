import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

// Fontes servidas pelo próprio app (licença OFL): sem chamadas a terceiros.
const geistSans = localFont({ src: "./fonts/Geist-Variable.woff2", variable: "--font-geist-sans", weight: "100 900" });
const geistMono = localFont({ src: "./fonts/GeistMono-Variable.woff2", variable: "--font-geist-mono", weight: "100 900" });
const instrumentSerif = localFont({
  src: "./fonts/instrument-serif-latin-400-normal.woff2",
  variable: "--font-instrument-serif",
  weight: "400",
});

export const metadata: Metadata = {
  title: { default: "AXIS", template: "%s | AXIS" },
  description: "One life. One system. Total clarity.",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="pt-BR"
      className={`${geistSans.variable} ${geistMono.variable} ${instrumentSerif.variable} h-full antialiased`}
    >
      <body className="min-h-full">{children}</body>
    </html>
  );
}

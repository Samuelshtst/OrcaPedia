import type { Metadata } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-sans" });
const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-heading",
});

export const metadata: Metadata = {
  title: "OrcaPedia — Paham Reksa Dana Sebelum Melangkah",
  description:
    "Platform edukasi dan agregasi informasi reksa dana dari tingkat dasar hingga lanjutan.",
  icons: {
    icon: "/embedded-logo-1.png",
    shortcut: "/embedded-logo-1.png",
    apple: "/embedded-logo-1.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id">
      <body className={`${inter.variable} ${jakarta.variable}`}>{children}</body>
    </html>
  );
}

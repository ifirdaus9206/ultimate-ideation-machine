import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Ultimate Ideation Machine (UIM) — Idea Jadi Projek",
  description:
    "Platform orkestrasi 10 lapisan ejen AI yang menukarkan masalah kepada peluang disahkan, prototaip MVP, dan pelan pelaksanaan berasaskan bukti.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ms">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}

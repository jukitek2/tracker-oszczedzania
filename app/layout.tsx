import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Tracker oszczędzania",
  description:
    "Prywatny panel do śledzenia celów oszczędnościowych, historii wpłat i miesięcznych zarobków.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pl">
      <body>{children}</body>
    </html>
  );
}
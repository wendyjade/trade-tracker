import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "BloomTrades",
  description: "Trading tracker and journal for execution review, analytics, and daily reflection."
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

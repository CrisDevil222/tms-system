import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import AccessTracker from "@/components/providers/AccessTracker";
import "./globals.css";

const inter = Inter({
  subsets: ["vietnamese", "latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "PMQL Hùng Liên",
  description: "Quản lý Lô Hàng & Mẫu in",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
  themeColor: "#0f172a",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="vi">
      <body className={`${inter.variable} font-sans antialiased bg-gray-50`}>
        <AccessTracker />
        {children}
      </body>
    </html>
  );
}

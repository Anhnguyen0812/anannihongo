import type { Metadata } from "next";
import { Noto_Sans_JP } from "next/font/google";
import "./globals.css";
import ClientProviders from "@/components/ClientProviders";

const notoSansJP = Noto_Sans_JP({
  variable: "--font-noto-sans-jp",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "AnAn Nihongo - Học tiếng Nhật Online",
  description: "Nền tảng học tiếng Nhật trực tuyến hàng đầu với lộ trình bài bản và phương pháp hiện đại.",
  icons: {
    icon: [
      { url: "/logo.svg", type: "image/svg+xml" },
    ],
    shortcut: "/logo.svg",
    apple: "/logo.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" className="scroll-smooth mdl-js" suppressHydrationWarning>
      <body
        className={`${notoSansJP.variable} font-sans antialiased bg-background text-foreground`}
      >
        <ClientProviders>
          {children}
        </ClientProviders>
        <footer className="border-t border-border bg-background px-4 py-3 text-center text-xs text-text-muted">
          <span lang="en">App dev by <strong className="font-semibold text-primary">anhngp</strong></span>
        </footer>
      </body>
    </html>
  );
}


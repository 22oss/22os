import type { Metadata, Viewport } from "next";
import { PullToRefresh } from "@/ui/pull-to-refresh";
import { Toast } from "@/ui/toast";
import "./globals.css";

export const metadata: Metadata = {
  title: "22OS",
  description: "여러 업체가 함께 쓰는 예약·소통 플랫폼",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

// 손님 화면은 (app)/layout.tsx, 관리자 화면은 admin/layout.tsx가 각자의 틀을 입힌다
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className="h-full antialiased">
      <body className="min-h-full font-sans">
        <PullToRefresh />
        {children}
        <Toast />
      </body>
    </html>
  );
}

import type { Metadata, Viewport } from "next";
import { MODE_SCRIPT } from "@/ui/mode-script";
import { THEME_SCRIPT } from "@/ui/theme-script";
import { OfflineStrip, Toast } from "@/ui/toast";
import { WelcomeSelector } from "@/ui/welcome-selector";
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
    // 아래 스크립트가 화면을 그리기 전에 data-theme, data-mode를 바꾸므로, 서버가 보낸 것과 달라도 경고하지 않게 한다
    <html lang="ko" className="h-full antialiased" data-theme="light" data-mode="normal" suppressHydrationWarning>
      <body className="min-h-full font-sans">
        {/* 저장해 둔 화면 설정(밝게, 어둡게, 기기 설정 따름)과 고른 모드(일반, 큰글씨, 아직 안 고름)를 첫 화면을 그리기 전에 적용한다.
            나중에 적용하면 밝은 화면이나 고르기 전의 화면이 번쩍 보인다 */}
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT + MODE_SCRIPT }} />
        {/* 아직 모드를 고르지 않은 기기에서는 이 안을 숨기고 첫 화면 분기만 보인다 (globals.css) */}
        <div className="site">
          <OfflineStrip />
          {children}
          <Toast />
        </div>
        <WelcomeSelector />
      </body>
    </html>
  );
}

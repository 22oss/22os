import type { Metadata, Viewport } from "next";
import { Toast } from "@/ui/toast";
import "./globals.css";

export const metadata: Metadata = {
  title: "22OS",
  description: "예약부터 퇴장·정리까지 매장 운영을 한 흐름으로 잇는 운영 시스템",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className="h-full antialiased">
      <body className="min-h-full font-sans">
        <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-4 px-4 py-4 tablet:px-6">
          <header className="flex items-center gap-3">
            <div
              aria-hidden="true"
              className="grid size-10 place-items-center rounded-xl bg-brand font-bold text-white"
            >
              22
            </div>
            <div className="min-w-0">
              <p className="text-lg font-bold leading-tight">22OS</p>
              <p className="text-xs text-muted">22분식당 · 예시 데이터로 동작하는 화면입니다</p>
            </div>
          </header>
          {children}
        </div>
        <Toast />
      </body>
    </html>
  );
}

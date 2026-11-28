import type { Metadata, Viewport } from "next";
import Link from "next/link";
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

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className="h-full antialiased">
      <body className="min-h-full font-sans">
        <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-4 px-4 py-4 tablet:px-6">
          <header>
            <Link href="/" className="inline-flex items-center gap-3">
              <span aria-hidden="true" className="grid size-10 place-items-center rounded-xl bg-brand font-bold text-white">
                22
              </span>
              <span className="min-w-0">
                <span className="block text-lg font-bold leading-tight">22OS</span>
                <span className="block text-xs text-muted">예약·소통 플랫폼 · 예시 데이터로 동작합니다</span>
              </span>
            </Link>
          </header>
          {children}
        </div>
        <Toast />
      </body>
    </html>
  );
}

import { Suspense } from "react";
import Link from "next/link";
import { AppNav, NavView } from "@/ui/app-nav";
import { Logo } from "@/ui/logo";
import { ModeButton } from "@/ui/welcome-selector";

/** 손님 화면의 틀: 가게를 찾고, 예약하고, 평가하는 앱 */
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[1080px] flex-col px-4 pb-24 tablet:px-6 desktop:pb-12">
      <header className="flex items-center justify-between gap-4 py-3">
        <Link href="/" aria-label="22OS 홈" className="inline-flex items-center gap-2">
          <Logo className="h-10" />
        </Link>
        <div className="flex items-center gap-3">
          {/* 주소를 미리 알 수 없는 화면(가게 페이지 등)에서는 지금 위치 표시 없이 먼저 그린다 */}
          <Suspense fallback={<NavView path={null} />}>
            <AppNav />
          </Suspense>
          <ModeButton />
        </div>
      </header>
      <main className="flex flex-1 flex-col gap-8 pt-2">{children}</main>
    </div>
  );
}

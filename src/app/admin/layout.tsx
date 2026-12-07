import Link from "next/link";
import { Suspense } from "react";
import { AdminSession, NoticeStrip } from "@/ui/admin-gate";
import { Logo } from "@/ui/logo";
import { ModeButton } from "@/ui/welcome-selector";

/** 관리자 화면의 틀: 업체를 운영하는 직원·관리자와 플랫폼 운영자가 쓴다 */
export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="min-h-dvh bg-canvas">
    <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-4 px-4 py-4 tablet:px-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/admin" className="inline-flex items-center gap-3">
          <Logo className="h-11 shrink-0" />
          <span className="min-w-0">
            <span className="flex items-center gap-2">
              <span className="rounded-md bg-ink px-1.5 py-0.5 text-xs font-bold text-surface">관리자</span>
            </span>
            <span className="mt-1 block text-xs text-muted">업체 운영 화면입니다. 예시 데이터로 동작합니다.</span>
          </span>
        </Link>
        <div className="flex flex-wrap items-center gap-4">
          <AdminSession />
          {/* 사업주와 총관리자 모두 여기서 일반 상세 모드와 큰글씨 간편 모드를 바꾼다 */}
          <ModeButton />
          <Link href="/" className="text-sm font-semibold text-muted underline underline-offset-4">
            손님 화면 보기
          </Link>
        </div>
      </header>
      {/* 지금 주소를 미리 알 수 없는 화면에서는 띠 없이 먼저 그린다 */}
      <Suspense fallback={null}>
        <NoticeStrip />
      </Suspense>
      {children}
    </div>
    </div>
  );
}

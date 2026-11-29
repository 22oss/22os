"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "./icons";
// 홈 화면에 추가할 수 있다는 브라우저의 신호는 페이지를 연 직후에 오므로, 모든 손님 화면에서 미리 받아 둔다
import "./install";

const TABS: { href: string; label: string; icon: IconName; on: (path: string) => boolean }[] = [
  { href: "/", label: "홈", icon: "home", on: (p) => p === "/" },
  { href: "/category/all", label: "둘러보기", icon: "search", on: (p) => p.startsWith("/category") || p.startsWith("/store") },
  { href: "/saved", label: "저장", icon: "heart", on: (p) => p === "/saved" },
  { href: "/bookings", label: "내 예약", icon: "calendar", on: (p) => p === "/bookings" },
  { href: "/my", label: "마이", icon: "user", on: (p) => p === "/my" || p === "/settings" },
];

/** 손님 화면의 이동 메뉴. 휴대폰·태블릿은 아래 탭, PC는 위쪽 메뉴로 보인다. */
export function NavView({ path }: { path: string | null }) {
  return (
    <>
      <nav aria-label="메뉴" className="hidden items-center gap-1 desktop:flex">
        {TABS.map((t) => {
          const on = path !== null && t.on(path);
          return (
            <Link
              key={t.href}
              href={t.href}
              aria-current={on ? "page" : undefined}
              className={`rounded-full px-4 py-2 text-sm font-semibold ${on ? "bg-ink text-surface" : "text-muted hover:bg-surface"}`}
            >
              {t.label}
            </Link>
          );
        })}
      </nav>
      <nav
        aria-label="메뉴"
        className="fixed inset-x-0 bottom-0 z-10 grid auto-cols-fr grid-flow-col border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] desktop:hidden"
      >
        {TABS.map((t) => {
          const on = path !== null && t.on(path);
          return (
            <Link
              key={t.href}
              href={t.href}
              aria-current={on ? "page" : undefined}
              className={`flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${on ? "text-brand" : "text-muted"}`}
            >
              <Icon name={t.icon} className={`size-6 ${on ? "fill-brand-soft" : ""}`} />
              {t.label}
            </Link>
          );
        })}
      </nav>
    </>
  );
}

export function AppNav() {
  return <NavView path={usePathname()} />;
}

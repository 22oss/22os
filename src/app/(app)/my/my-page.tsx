"use client";

import Link from "next/link";
import { Icon, type IconName } from "@/ui/icons";
import { usePlatform } from "@/ui/store";

function Go({ href, icon, label, count }: { href: string; icon: IconName; label: string; count?: string }) {
  return (
    <li>
      <Link href={href} className="flex min-h-14 items-center gap-3 px-4 hover:bg-canvas">
        <Icon name={icon} className="size-5 text-muted" />
        <span className="flex-1 font-medium">{label}</span>
        {count && <span className="text-sm font-semibold tabular-nums text-brand">{count}</span>}
        <Icon name="chevron" className="size-5 text-gray-400" />
      </Link>
    </li>
  );
}

/** 마이페이지: 내 계정, 내 예약과 저장한 곳으로 가는 길, 설정 */
export function MyPage() {
  const { entries, bookings, saved } = usePlatform();
  // 아직 방문 전인 예약만 센다
  const upcoming = bookings.filter(({ businessId, visitId }) => {
    const visit = entries?.find((e) => e.business.id === businessId)?.ops.visits.find((v) => v.id === visitId);
    return visit?.status === "expected" || visit?.status === "late";
  }).length;

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold tracking-tight">마이</h1>
        <Link href="/settings" aria-label="설정" className="grid size-11 place-items-center rounded-full text-muted hover:bg-white hover:text-ink">
          <Icon name="settings" className="size-6" />
        </Link>
      </div>

      <section className="flex items-center gap-4 rounded-2xl border border-line bg-white p-4">
        <span className="grid size-14 shrink-0 place-items-center rounded-full bg-brand-soft text-brand">
          <Icon name="user" className="size-7" />
        </span>
        <div className="min-w-0">
          <p className="font-bold">손님</p>
          <p className="text-sm text-muted">로그인은 준비 중입니다. 지금은 이 기기에서 넣은 예약과 저장한 곳만 보입니다.</p>
        </div>
      </section>

      <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">
        <Go href="/bookings" icon="calendar" label="내 예약" count={upcoming ? `${upcoming}건` : undefined} />
        <Go href="/saved" icon="heart" label="저장한 곳" count={saved.length ? `${saved.length}곳` : undefined} />
        <Go href="/settings" icon="settings" label="설정" />
      </ul>
    </div>
  );
}

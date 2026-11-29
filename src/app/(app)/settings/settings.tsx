"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Icon, type IconName } from "@/ui/icons";
import pkg from "../../../../package.json";

const row = "flex min-h-14 w-full items-center gap-3 px-4 text-left";

function Go({ href, icon, label }: { href: string; icon: IconName; label: string }) {
  return (
    <li>
      <Link href={href} className={`${row} hover:bg-canvas`}>
        <Icon name={icon} className="size-5 text-muted" />
        <span className="flex-1 font-medium">{label}</span>
        <Icon name="chevron" className="size-5 text-gray-400" />
      </Link>
    </li>
  );
}

export function Settings() {
  const router = useRouter();
  const [info, setInfo] = useState(false);
  const taps = useRef({ count: 0, last: 0 });

  // 정보를 2초 안에 이어서 다섯 번 누르면 관리자 로그인이 열린다. 손님에게는 보이지 않는 입구다.
  const onInfo = () => {
    const t = Date.now();
    taps.current = { count: t - taps.current.last < 2000 ? taps.current.count + 1 : 1, last: t };
    setInfo(true);
    if (taps.current.count >= 5) {
      taps.current.count = 0;
      router.push("/admin/login");
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-4">
      <h1 className="text-2xl font-extrabold tracking-tight">설정</h1>

      <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">
        <li className={row}>
          <Icon name="user" className="size-5 text-muted" />
          <span className="flex-1 font-medium">로그인</span>
          <span className="text-sm text-muted">준비 중</span>
        </li>
        <Go href="/my" icon="calendar" label="내 예약" />
        <Go href="/saved" icon="heart" label="저장한 곳" />
      </ul>

      <div className="overflow-hidden rounded-2xl border border-line bg-white">
        <button type="button" aria-expanded={info} onClick={onInfo} className={`${row} hover:bg-canvas`}>
          <Icon name="info" className="size-5 text-muted" />
          <span className="flex-1 font-medium">정보</span>
          <span className="text-sm tabular-nums text-muted">버전 {pkg.version}</span>
        </button>
        {info && (
          <div className="border-t border-line px-4 py-3 text-sm leading-relaxed text-muted">
            <p>22OS는 손님과 가게를 예약으로 잇는 플랫폼입니다.</p>
            <p>지금은 예시 데이터로 동작해, 예약과 저장한 곳은 새로 고치면 사라집니다.</p>
          </div>
        )}
      </div>
    </div>
  );
}

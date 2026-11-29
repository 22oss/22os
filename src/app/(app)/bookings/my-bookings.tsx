"use client";

import { useState } from "react";
import Link from "next/link";
import { orderText } from "@/domain/ops";
import type { VisitStatus } from "@/domain/transitions";
import { Bubble } from "@/ui/bubble";
import * as cls from "@/ui/classes";
import { hhmm, monthDay, weekday } from "@/ui/format";
import { Loading } from "@/ui/shop";
import { dispatchTo, usePlatform } from "@/ui/store";

// 관리자 화면의 상태를 손님이 읽는 말로 바꾼 것
// say는 그 상태에서 가게가 손님에게 건네는 말이다
const STATUS: Record<VisitStatus, { text: string; say: string; tone: string }> = {
  expected: { text: "예약됨", say: "자리를 준비해 둘게요.", tone: "bg-brand-soft text-brand" },
  late: { text: "늦는다고 전달됨", say: "늦는다고 전달받았어요. 자리는 그대로 둘게요.", tone: "bg-amber-100 text-amber-800" },
  arrived: { text: "도착 확인", say: "도착을 확인했어요. 곧 자리로 안내할게요.", tone: "bg-blue-100 text-blue-800" },
  seated: { text: "이용 중", say: "편하게 이용하세요.", tone: "bg-blue-100 text-blue-800" },
  left: { text: "이용 완료", say: "와 주셔서 고맙습니다. 어땠는지 들려주세요.", tone: "bg-gray-100 text-gray-700" },
  no_show: { text: "방문하지 않음", say: "오지 않으셔서 예약을 닫았어요.", tone: "bg-red-100 text-red-700" },
  canceled: { text: "취소됨", say: "예약을 취소했어요.", tone: "bg-gray-100 text-gray-500" },
};

/** 이 손님이 넣은 예약. 가게가 상태를 바꾸면 여기에도 그대로 보인다. */
export function MyBookings() {
  const { entries, bookings } = usePlatform();
  const [canceling, setCanceling] = useState<string | null>(null);
  if (!entries) return <Loading />;

  const list = bookings.flatMap(({ businessId, visitId }) => {
    const entry = entries.find((e) => e.business.id === businessId);
    const visit = entry?.ops.visits.find((v) => v.id === visitId);
    return entry && visit ? [{ entry, visit }] : [];
  });

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-extrabold tracking-tight">내 예약</h1>
      {list.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl bg-surface p-8 text-center">
          <p className="font-semibold">아직 예약이 없습니다.</p>
          <p className="text-sm text-muted">가게 페이지에서 날짜와 시간을 골라 예약해 보세요.</p>
          <Link href="/category/all" className={`${cls.primary} inline-flex items-center`}>
            가게 둘러보기
          </Link>
        </div>
      ) : (
        <ul className="grid gap-3 tablet:grid-cols-2">
          {list.map(({ entry, visit: v }) => {
            const b = entry.business;
            const slot = v.slotId ? entry.ops.slots.find((s) => s.id === v.slotId) : undefined;
            const want = !slot && v.wantSlotId ? entry.ops.slots.find((s) => s.id === v.wantSlotId) : undefined;
            const open = v.status === "expected" || v.status === "late";
            return (
              <li key={v.id} className={`${cls.card} flex flex-col gap-3`}>
                <div className="flex items-start justify-between gap-2">
                  <Link href={`/store/${b.id}`} className="font-bold underline-offset-4 hover:underline">
                    {b.name}
                  </Link>
                  <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS[v.status].tone}`}>{STATUS[v.status].text}</span>
                </div>
                <p className="text-lg font-extrabold tabular-nums tracking-tight">
                  {monthDay(v.scheduledAt!)} ({weekday(v.scheduledAt!)}) {hhmm(v.scheduledAt!)}
                  <span className="ml-2 text-sm font-semibold text-muted">{v.partySize}명</span>
                </p>
                <Bubble from="them">{STATUS[v.status].say}</Bubble>
                {slot && v.status !== "left" && <p className="text-sm">준비된 자리: {slot.name}</p>}
                {want && open && <p className="text-sm">{v.wantAuto ? `맡을 분: ${want.name}` : `고른 자리: ${want.name}`}</p>}
                {v.order && <p className="break-words text-sm">미리 고른 것: {orderText(v.order)}</p>}
                {v.mood && <p className="text-sm">고른 기분: {v.mood}</p>}
                {v.note && <p className="break-words text-sm text-muted">전한 말: {v.note}</p>}
                {v.caution && <p className="break-words text-sm font-semibold text-red-700">확인 요청: {v.caution}</p>}
                {open &&
                  (canceling === v.id ? (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        className={`${cls.danger} flex-1`}
                        onClick={() => {
                          dispatchTo(b.id, { type: "cancel_visit", visitId: v.id }, "예약을 취소했습니다.");
                          setCanceling(null);
                        }}
                      >
                        예약 취소하기
                      </button>
                      <button type="button" className={`${cls.plain} flex-1`} onClick={() => setCanceling(null)}>
                        그대로 두기
                      </button>
                    </div>
                  ) : (
                    <button type="button" className={cls.plain} onClick={() => setCanceling(v.id)}>
                      예약 취소
                    </button>
                  ))}
                {v.status === "left" && (
                  <Link href={`/store/${b.id}#reviews`} className={`${cls.primary} inline-flex items-center justify-center`}>
                    리뷰 쓰기
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

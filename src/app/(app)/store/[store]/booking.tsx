"use client";

import { useState } from "react";
import Link from "next/link";
import { bookingTimes, dayStart, KINDS } from "@/domain/business";
import { bookingClosed, openSlotIds, openSlots, orderText, type Ops } from "@/domain/ops";
import { Bubble } from "@/ui/bubble";
import * as cls from "@/ui/classes";
import { FloorPlan } from "@/ui/floor-plan";
import { hhmm, monthDay, weekday, won } from "@/ui/format";
import { book, usePlatform, type Entry } from "@/ui/store";

const DAY = 24 * 3_600_000;
const pick = "min-h-11 rounded-xl border text-sm font-semibold tabular-nums";
const pickOn = "border-brand bg-brand text-white";
const pickOff = "border-line bg-white";

/** 예약을 단계별 탭으로 나눠 받는다: 일정 → 자리 → 메뉴 → 예약자. 한 번에 한 단계만 보인다. */
export function Booking({ entry, className = "" }: { entry: Entry; className?: string }) {
  const { now } = usePlatform();
  const b = entry.business;
  const [day, setDay] = useState(0); // 오늘부터 며칠 뒤
  const [picked, setPicked] = useState<number | null>(null);
  const [party, setParty] = useState(2);
  const [booked, setBooked] = useState(false);
  const [wanted, setWanted] = useState<string | null>(null);
  const [qty, setQty] = useState<Record<string, number>>({});
  const [tab, setTab] = useState(0);

  const date = dayStart(now) + day * DAY;
  const { turnMin, labels } = KINDS[b.kind];
  // 자리 수 기준 시간대 예약: 시각마다 이 인원이 앉을 수 있는 자리가 남아 있어야 고를 수 있다
  const times = bookingTimes(b.hours, date, now).map((t) => ({ t, left: openSlots(entry.ops, t, party, turnMin, now) }));
  const fits = entry.ops.slots.some((slot) => slot.capacity >= party);
  // 고른 뒤에 그 시각이 지나갔거나 마감됐으면 고르지 않은 것으로 본다
  const time = picked !== null && times.some((x) => x.t === picked && x.left > 0) ? picked : null;

  // 고른 시간에 이 인원이 직접 고를 수 있는 자리. 다른 손님의 정보는 빼고 고를 수 있는지만 배치도에 넘긴다.
  const open = time === null ? [] : openSlotIds(entry.ops, time, party, turnMin, now);
  const plan: Ops = {
    floor: entry.ops.floor,
    visits: [],
    requests: [],
    slots: entry.ops.slots.map(({ id, name, capacity, layout }) => ({ id, name, capacity, layout, status: open.includes(id) ? "available" : "blocked" })),
  };
  const seat = entry.ops.slots.find((slot) => slot.id === wanted && open.includes(slot.id)) ?? null;

  // 미리 고른 메뉴. 가게가 그 사이에 내린 메뉴는 빠진다.
  const order = b.menu.filter((m) => qty[m.id] > 0).map((m) => ({ name: m.name, qty: qty[m.id], price: m.price }));
  const total = order.reduce((sum, line) => sum + line.price * line.qty, 0);
  const step = (id: string, by: number) => setQty({ ...qty, [id]: Math.min(20, Math.max(0, (qty[id] ?? 0) + by)) });

  // 시간을 골라야 다음 단계로 갈 수 있다. 날짜나 인원을 바꿔 시간이 풀리면 첫 단계로 돌아온다.
  const steps = [
    { key: "when", label: "일정" },
    { key: "seat", label: labels.slot },
    ...(b.menu.length > 0 ? [{ key: "menu", label: labels.menu }] : []),
    { key: "who", label: "예약자" },
  ];
  const at = time === null ? 0 : Math.min(tab, steps.length - 1);
  const on = steps[at].key;
  const summary =
    time === null
      ? "날짜와 시간을 골라 주세요."
      : [`${monthDay(time)} ${hhmm(time)}`, `${party}명`, seat?.name, order.length > 0 ? orderText(order) : null].filter(Boolean).join(", ");
  const panel = "flex flex-col gap-4";

  return (
    <section id="book" aria-labelledby="book-title" className={`flex flex-col gap-4 rounded-3xl border border-line bg-white p-5 shadow-[0_12px_32px_-20px_rgb(0_0_0/0.18)] ${className}`}>
      <h2 id="book-title" className="text-lg font-bold">
        예약
      </h2>

      {booked ? (
        <div className="flex flex-col gap-3" role="status">
          <p className="text-xs font-semibold text-muted">{b.name}</p>
          <Bubble from="them" tone="bg-brand-soft" className="say">
            <strong className="text-brand">예약했습니다.</strong> 자리를 준비해 둘게요. 일정이 바뀌면 내 예약에서 취소할 수 있어요.
          </Bubble>
          <Link href="/bookings" className={`${cls.primary} inline-flex items-center justify-center`}>
            내 예약 보기
          </Link>
          <button type="button" className={cls.plain} onClick={() => setBooked(false)}>
            하나 더 예약하기
          </button>
        </div>
      ) : (
        <>
          <ol role="tablist" aria-label="예약 단계" className="grid auto-cols-fr grid-flow-col gap-1 rounded-2xl bg-canvas p-1">
            {steps.map((s, i) => (
              <li key={s.key} role="presentation">
                <button
                  type="button"
                  role="tab"
                  aria-selected={i === at}
                  disabled={i > 0 && time === null}
                  onClick={() => setTab(i)}
                  className={`flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl px-1 text-sm font-semibold disabled:text-gray-400 ${i === at ? "bg-white text-ink shadow-sm" : "text-muted"}`}
                >
                  <span className={`grid size-5 shrink-0 place-items-center rounded-full text-[11px] tabular-nums ${i === at ? "bg-brand text-white" : i < at ? "bg-brand-soft text-brand" : "bg-white text-muted"}`}>
                    {i + 1}
                  </span>
                  <span className="truncate">{s.label}</span>
                </button>
              </li>
            ))}
          </ol>

          <div role="tabpanel" aria-label="일정" hidden={on !== "when"} className={panel}>
            <div role="group" aria-label="날짜" className="flex gap-2">
              {Array.from({ length: 7 }, (_, i) => {
                const t = dayStart(now) + i * DAY;
                return (
                  <button
                    key={i}
                    type="button"
                    aria-pressed={i === day}
                    onClick={() => {
                      setDay(i);
                      setPicked(null);
                    }}
                    className={`${pick} flex min-w-0 flex-1 flex-col items-center justify-center py-1.5 ${i === day ? pickOn : pickOff}`}
                  >
                    <span className="text-xs font-medium opacity-80">{i === 0 ? "오늘" : i === 1 ? "내일" : weekday(t)}</span>
                    <span>{new Date(t + 9 * 3_600_000).getUTCDate()}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between gap-3">
              <span className="text-sm font-semibold">인원</span>
              <div className="flex items-center gap-1">
                <button type="button" aria-label="인원 줄이기" disabled={party <= 1} onClick={() => setParty(party - 1)} className={`${cls.plain} w-11 px-0 disabled:opacity-40`}>
                  −
                </button>
                <output aria-live="polite" className="w-12 text-center font-bold tabular-nums">
                  {party}명
                </output>
                <button type="button" aria-label="인원 늘리기" disabled={party >= 20} onClick={() => setParty(party + 1)} className={`${cls.plain} w-11 px-0 disabled:opacity-40`}>
                  +
                </button>
              </div>
            </div>

            {bookingClosed(entry.ops, date) ? (
              <p className="rounded-xl bg-canvas p-4 text-center text-sm text-muted">
                {monthDay(date)}은 가게가 붐벼 앱 예약을 잠시 받지 않습니다. 다른 날짜를 골라 주세요.
              </p>
            ) : !fits ? (
              <p className="rounded-xl bg-canvas p-4 text-center text-sm text-muted">
                {party}명이 함께 앉을 수 있는 {labels.slot}이(가) 없습니다. 인원을 나누거나 가게에 문의해 주세요.
              </p>
            ) : times.length === 0 ? (
              <p className="rounded-xl bg-canvas p-4 text-center text-sm text-muted">
                {monthDay(date)}은 예약할 수 있는 시간이 지났습니다. 다른 날짜를 골라 주세요.
              </p>
            ) : (
              <>
                <div role="group" aria-label="시간" className="grid grid-cols-4 gap-2 tablet:grid-cols-6 desktop:grid-cols-4">
                  {times.map(({ t, left }) => (
                    <button
                      key={t}
                      type="button"
                      disabled={left === 0}
                      aria-pressed={t === time}
                      aria-label={left === 0 ? `${hhmm(t)} 마감` : undefined}
                      onClick={() => setPicked(t)}
                      className={`${pick} ${t === time ? pickOn : left === 0 ? "border-line bg-canvas text-gray-400 line-through" : pickOff}`}
                    >
                      {hhmm(t)}
                    </button>
                  ))}
                </div>
                <p className="text-xs text-muted">
                  줄이 그어진 시간은 {party}명 자리가 마감됐습니다. 예약하면 {turnMin}분 동안 자리를 잡아 둡니다.
                </p>
              </>
            )}
          </div>

          <div role="tabpanel" aria-label={labels.slot} hidden={on !== "seat"} className={panel}>
            {open.length === 0 ? (
              <p className="rounded-xl bg-canvas p-4 text-center text-sm text-muted">직접 고를 수 있는 {labels.slot}이(가) 없습니다. 가게에서 정해 드립니다.</p>
            ) : (
              <>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm font-semibold">{labels.slot} 고르기 (선택)</span>
                  {seat && (
                    <button type="button" className="text-sm font-semibold text-muted underline underline-offset-4" onClick={() => setWanted(null)}>
                      고르지 않기
                    </button>
                  )}
                </div>
                <FloorPlan ops={plan} now={now} selectedId={seat?.id ?? null} onSelect={setWanted} selectable={(slot) => slot.status === "available"} />
                <p className="text-xs text-muted" role="status">
                  {seat
                    ? `${seat.name}(${seat.capacity}인석)을(를) 골랐습니다.`
                    : `원하는 ${labels.slot}을(를) 누르세요. 고르지 않으면 가게에서 정해 드립니다.`}
                </p>
              </>
            )}
          </div>

          <div role="tabpanel" aria-label={labels.menu} hidden={on !== "menu"} className={panel}>
            <span className="text-sm font-semibold">{labels.menu} 미리 고르기 (선택)</span>
            <ul className="divide-y divide-line rounded-xl border border-line">
              {b.menu.map((m) => (
                <li key={m.id} className="flex items-center justify-between gap-2 py-1.5 pl-3 pr-1.5">
                  <span className="min-w-0 text-sm">
                    <span className="block font-semibold">{m.name}</span>
                    <span className="text-muted tabular-nums">{won(m.price)}</span>
                  </span>
                  <span className="flex shrink-0 items-center">
                    <button type="button" aria-label={`${m.name} 줄이기`} disabled={!qty[m.id]} onClick={() => step(m.id, -1)} className="grid size-11 place-items-center rounded-lg text-lg font-semibold hover:bg-canvas disabled:opacity-30">
                      −
                    </button>
                    <output aria-live="polite" className="w-6 text-center text-sm font-bold tabular-nums">
                      {qty[m.id] ?? 0}
                    </output>
                    <button type="button" aria-label={`${m.name} 늘리기`} onClick={() => step(m.id, 1)} className="grid size-11 place-items-center rounded-lg text-lg font-semibold hover:bg-canvas">
                      +
                    </button>
                  </span>
                </li>
              ))}
            </ul>
            <p className="text-xs text-muted" role="status">
              {order.length > 0
                ? `미리 고른 것 합계 ${won(total)}. 계산은 가게에서 합니다.`
                : "미리 골라 두면 도착하자마자 가게에 전달됩니다."}
            </p>
          </div>

          <p className="border-t border-line pt-4 text-sm font-semibold" role="status">
            {summary}
          </p>

          {/* 단계를 오가도 적은 내용이 남도록 예약자 단계는 감추기만 한다 */}
          <form
            hidden={on !== "who"}
            className="flex flex-col gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (time === null) return;
              const f = new FormData(e.currentTarget);
              const text = (k: string) => String(f.get(k) ?? "");
              if (book(b.id, { name: text("name"), partySize: party, scheduledAt: time, phone: text("phone"), note: text("note"), caution: text("caution"), wantSlotId: seat?.id, order })) {
                e.currentTarget.reset();
                setPicked(null);
                setWanted(null);
                setQty({});
                setTab(0);
                setBooked(true);
              }
            }}
          >
            <label className="flex flex-col gap-1 text-sm">
              <span className="text-muted">예약자 이름</span>
              <input name="name" required maxLength={40} autoComplete="name" className={cls.field} />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              <span className="text-muted">연락처 (선택)</span>
              <input name="phone" type="tel" inputMode="tel" maxLength={20} autoComplete="tel" className={cls.field} />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              <span className="text-muted">가게에 전할 말 (선택)</span>
              <input name="note" maxLength={100} placeholder={`예: ${labels.noteExample}`} className={cls.field} />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              <span className="text-muted">꼭 확인해야 할 점 (선택)</span>
              <input name="caution" maxLength={100} placeholder={`예: ${labels.cautionExample}`} className={cls.field} />
              <span className="text-xs text-muted">적어 두면 가게에서 확인한 뒤에만 준비를 마칠 수 있습니다.</span>
            </label>
            <div className="flex gap-2">
              <button type="button" className={`${cls.plain} min-h-12 flex-1`} onClick={() => setTab(at - 1)}>
                이전
              </button>
              <button type="submit" className={`${cls.primary} min-h-12 flex-[2] text-base`}>
                예약하기
              </button>
            </div>
          </form>

          {on !== "who" && (
            <div className="flex gap-2">
              {at > 0 && (
                <button type="button" className={`${cls.plain} min-h-12 flex-1`} onClick={() => setTab(at - 1)}>
                  이전
                </button>
              )}
              <button type="button" disabled={time === null} className={`${cls.primary} min-h-12 flex-[2] text-base disabled:bg-gray-300`} onClick={() => setTab(at + 1)}>
                다음
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}

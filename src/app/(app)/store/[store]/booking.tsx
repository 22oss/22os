"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ASK_TEXT_MAX, askNote, NO_ASKS, parseAsks, reuseAsks, type Asks } from "@/domain/asks";
import { bookingTimes, canDo, dayStart, findMenu, KINDS, whoCan } from "@/domain/business";
import { bookingClosed, openSlotIds, openSlots, orderText, type Ops } from "@/domain/ops";
import { Bubble } from "@/ui/bubble";
import * as cls from "@/ui/classes";
import { FloorPlan } from "@/ui/floor-plan";
import { hhmm, josa, monthDay, weekday, won } from "@/ui/format";
import { Thumb } from "@/ui/photo";
import { MenuSearch } from "@/ui/shop";
import { book, usePlatform, type Entry } from "@/ui/store";

const DAY = 24 * 3_600_000;
const pick = "min-h-11 rounded-xl border text-sm font-semibold tabular-nums";
const pickOn = "border-brand bg-brand text-white";
const pickOff = "border-line bg-surface";

/** 왼쪽 선택 조건판의 한 줄. 아직 안 골랐으면 value가 null이다. */
export type BoardRow = { label: string; value: string | null };

// 예약을 마친 사전 요청. 다른 가게에서 "이전 조건 불러오기"로 다시 쓴다. 로그인 없이 이 브라우저에만 남는다.
const ASKS_KEY = "22os-last-asks";
function readLastAsks(): Asks | null {
  try {
    return parseAsks(localStorage.getItem(ASKS_KEY));
  } catch {
    return null; // 저장소를 막아 둔 브라우저
  }
}

/**
 * 예약을 단계별 탭으로 나눠 받는다. 한 번에 한 단계만 보인다.
 * 자리를 고르는 업종은 일정 → (기분) → 자리 → 메뉴 → 예약자, 사람을 고르는 업종(미용실 등)은 디자이너 → 시술 → 일정 → 예약자.
 * 고른 값은 onBoard로 가게 페이지 왼쪽의 선택 조건판에 넘긴다.
 */
export function Booking({ entry, className = "", onBoard }: { entry: Entry; className?: string; onBoard?: (rows: BoardRow[]) => void }) {
  const { now } = usePlatform();
  const b = entry.business;
  const [day, setDay] = useState(0); // 오늘부터 며칠 뒤
  const [picked, setPicked] = useState<number | null>(null);
  // 사람을 고르는 업종은 한 번에 한 손님을 받는다
  const person = KINDS[b.kind].booking === "person";
  const [party, setParty] = useState(person ? 1 : 2);
  const [booked, setBooked] = useState(false);
  const [wanted, setWanted] = useState<string | null>(null);
  const [qty, setQty] = useState<Record<string, number>>({});
  const [tab, setTab] = useState(0);
  const [q, setQ] = useState("");
  const [mood, setMood] = useState<string | null>(null);
  const [agreed, setAgreed] = useState<string[]>([]);
  const [asks, setAsks] = useState<Asks>(NO_ASKS);
  // Booking은 가게 목록을 불러온 뒤 브라우저에서만 그려지므로 처음부터 읽어도 된다
  const [last, setLast] = useState<Asks | null>(readLastAsks);
  const [skipped, setSkipped] = useState(0);
  const chips = b.asks ?? [];
  // 가게가 손님 예약에서 숨긴 자리는 고를 수 없다
  const slots = entry.ops.slots.filter((slot) => !slot.hidden);

  const date = dayStart(now) + day * DAY;
  const { turnMin, moods = [] } = KINDS[b.kind];
  // 가게가 정한 단계 이름이 있으면 업종의 이름 대신 쓴다
  const labels = { ...KINDS[b.kind].labels, ...b.labels };
  const agree = b.agree ?? [];
  const allAgreed = agree.every((item) => agreed.includes(item));
  const chosen = slots.find((slot) => slot.id === wanted) ?? null;
  // 미리 고른 메뉴. 가게가 그 사이에 내린 메뉴와, 고른 사람이 하지 않는 것은 빠진다.
  const sel = b.menu.filter((m) => qty[m.id] > 0 && (!person || !chosen || canDo(m, chosen.id)));
  // 사람을 고르는 업종: 고른 것을 모두 하는 사람만 이 예약을 맡을 수 있다
  const pool = (chosen ? [chosen] : slots).map((slot) => slot.id);
  const able = whoCan(sel, pool);
  // 손님에게 보여 줄 것: 지금 고른 것에 더해도 한 사람이 모두 할 수 있는 것만. 고른 사람이 하지 않는 것은 목록에서 뺀다.
  const menu = person ? b.menu.filter((m) => whoCan([...sel.filter((x) => x !== m), m], pool).length > 0) : b.menu;
  // 자리 수 기준 시간대 예약: 시각마다 이 인원이 앉을 수 있는 자리가 남아 있어야 고를 수 있다.
  // 사람을 고르는 업종에서는 맡을 수 있는 사람이 비어 있는 시각만 열린다.
  const found = findMenu(menu, q);
  const times = bookingTimes(b.hours, date, now).map((t) => ({
    t,
    left: person ? openSlotIds(entry.ops, t, party, turnMin, now).filter((id) => able.includes(id)).length : openSlots(entry.ops, t, party, turnMin, now),
  }));
  const fits = slots.some((slot) => slot.capacity >= party);
  // 고른 뒤에 그 시각이 지나갔거나 마감됐으면 고르지 않은 것으로 본다
  const time = picked !== null && times.some((x) => x.t === picked && x.left > 0) ? picked : null;

  // 고른 시간에 이 인원이 직접 고를 수 있는 자리. 다른 손님의 정보는 빼고 고를 수 있는지만 배치도에 넘긴다.
  const open = time === null ? [] : openSlotIds(entry.ops, time, party, turnMin, now);
  const plan: Ops = {
    floor: entry.ops.floor,
    visits: [],
    requests: [],
    slots: slots.map(({ id, name, capacity, layout }) => ({ id, name, capacity, layout, status: open.includes(id) ? "available" : "blocked" })),
  };
  // "상관없음"인데 고른 것을 아무나 할 수는 없으면, 그 시간에 비어 있고 할 수 있는 사람으로 정해 둔다.
  // 정해 두지 않으면 다음 손님이 그 사람을 골라, 맡을 사람이 없어질 수 있다.
  const auto = person && !chosen && able.length < slots.length ? (slots.find((slot) => able.includes(slot.id) && open.includes(slot.id)) ?? null) : null;
  // 자리는 시간을 고른 뒤에 고르므로 그 시간에 비어 있어야 하고, 사람은 먼저 고르므로 그대로 둔다
  const seat = person ? (chosen ?? auto) : chosen && open.includes(chosen.id) ? chosen : null;

  const order = sel.map((m) => ({ name: m.name, qty: qty[m.id], price: m.price }));
  const total = order.reduce((sum, line) => sum + line.price * line.qty, 0);
  const step = (id: string, by: number) => setQty({ ...qty, [id]: Math.min(20, Math.max(0, (qty[id] ?? 0) + by)) });

  // 앞 단계를 마쳐야 다음 단계가 열린다. 앞에서 고른 것이 풀리면 그 단계로 돌아온다.
  const when = { key: "when", label: "일정", ok: time !== null };
  const pickSeat = { key: "seat", label: labels.slot, ok: true };
  // 사람을 고르는 업종에서는 무엇을 받을지(시술) 하나 이상 골라야 한다
  const pickMenu = b.menu.length > 0 ? [{ key: "menu", label: labels.menu, ok: !person || order.length > 0 }] : [];
  // 기분은 어떤 자리가 맞을지(조용한 안쪽 자리 등)에 닿으므로 자리보다 먼저 묻는다
  const pickMood = moods.length > 0 ? [{ key: "mood", label: "기분", ok: true }] : [];
  const steps = [...(person ? [pickSeat, ...pickMenu, when] : [when, ...pickMood, pickSeat, ...pickMenu]), { key: "who", label: "예약자", ok: true }];
  const stuck = steps.findIndex((x) => !x.ok);
  const reach = stuck === -1 ? steps.length - 1 : stuck;
  const at = Math.min(tab, reach);
  const on = steps[at].key;
  const picks = [time !== null ? `${monthDay(time)} ${hhmm(time)}` : null, person ? null : `${party}명`, seat?.name, mood, order.length > 0 ? (person ? order.map((line) => line.name).join(", ") : orderText(order)) : null].filter(Boolean);
  const summary = person
    ? picks.length > 0
      ? picks.join(", ")
      : `${josa(labels.slot, "과/와")} ${josa(labels.menu, "을/를")} 골라 주세요.`
    : time === null
      ? "날짜와 시간을 골라 주세요."
      : picks.join(", ");
  const panel = "flex flex-col gap-4";

  // 왼쪽 선택 조건판: 예약자를 뺀 단계마다 고른 값, 그리고 사전 요청
  const menuText = order.length > 0 ? (person ? order.map((line) => line.name).join(", ") : orderText(order)) : null;
  const value: Record<string, string | null> = {
    when: time !== null ? `${monthDay(time)} ${hhmm(time)}${person ? "" : ` · ${party}명`}` : null,
    // 사람을 고르는 업종은 "상관없음"이 처음부터 골라져 있다
    seat: person ? (chosen?.name ?? "상관없음") : (seat?.name ?? null),
    mood,
    menu: menuText,
  };
  const board: BoardRow[] = [...steps.filter((s) => s.key !== "who").map((s) => ({ label: s.label, value: value[s.key] })), { label: "사전 요청", value: askNote(asks) || null }];
  const boardKey = JSON.stringify(board);
  useEffect(() => onBoard?.(JSON.parse(boardKey)), [boardKey, onBoard]);

  return (
    <section id="book" aria-labelledby="book-title" className={`flex flex-col gap-4 rounded-3xl border border-line bg-surface p-5 shadow-[0_12px_32px_-20px_rgb(0_0_0/0.18)] ${className}`}>
      <h2 id="book-title" className="text-lg font-bold max-desktop:sr-only">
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
                  disabled={i > reach}
                  onClick={() => setTab(i)}
                  className={`flex min-h-11 w-full items-center justify-center gap-1 rounded-xl px-0.5 text-[13px] font-semibold disabled:text-gray-400 ${i === at ? "bg-surface text-ink shadow-sm" : "text-muted"}`}
                >
                  <span className={`grid size-[18px] shrink-0 place-items-center rounded-full text-[11px] tabular-nums ${i === at ? "bg-brand text-white" : i < at ? "bg-brand-soft text-brand" : "bg-surface text-muted"}`}>
                    {i + 1}
                  </span>
                  {/* 좁은 화면에서는 긴 이름(교감존·좌석)을 가운데 점 뒤에서 줄바꿈한다 */}
                  <span className="break-keep text-center leading-tight">{s.label.replaceAll("·", "·\u200b")}</span>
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

            <div className={person ? "hidden" : "flex items-center justify-between gap-3"}>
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
                {person ? `예약을 받는 ${josa(labels.slot, "이/가")} 아직 없습니다.` : `${party}명이 함께 앉을 수 있는 ${josa(labels.slot, "이/가")} 없습니다. 인원을 나누거나 가게에 문의해 주세요.`}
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
                  {b.notice ??
                    (person
                      ? `줄이 그어진 시간은 ${chosen ? `${chosen.name}의 ` : ""}예약이 마감됐습니다.`
                      : `줄이 그어진 시간은 ${party}명 자리가 마감됐습니다. 예약하면 ${turnMin}분 동안 자리를 잡아 둡니다.`)}
                </p>
              </>
            )}
          </div>

          <div role="tabpanel" aria-label={labels.slot} hidden={on !== "seat"} className={panel}>
            {person ? (
              <>
                <span className="text-sm font-semibold">{labels.slot} 고르기</span>
                <div role="group" aria-label={labels.slot} className="flex flex-col gap-2">
                  {[null, ...slots].map((slot) => {
                    const mine = (slot?.id ?? null) === (chosen?.id ?? null);
                    return (
                      <button
                        key={slot?.id ?? "any"}
                        type="button"
                        aria-pressed={mine}
                        onClick={() => {
                          setWanted(slot?.id ?? null);
                          // 이 사람이 하지 않는 것은 고른 데서 뺀다
                          if (slot) setQty(Object.fromEntries(b.menu.filter((m) => qty[m.id] > 0 && canDo(m, slot.id)).map((m) => [m.id, qty[m.id]])));
                        }}
                        className={`flex min-h-14 items-center justify-between gap-3 rounded-xl border px-4 py-2 text-left ${mine ? "border-brand bg-brand-soft" : "border-line bg-surface"}`}
                      >
                        <span className="min-w-0">
                          <span className="block font-semibold">{slot ? slot.name : "상관없음"}</span>
                          <span className="block text-sm text-muted">{slot ? slot.note : "가능한 분으로 가게에서 정해 드립니다"}</span>
                        </span>
                        {mine && <span className="shrink-0 text-sm font-bold text-brand">선택</span>}
                      </button>
                    );
                  })}
                </div>
              </>
            ) : open.length === 0 ? (
              <p className="rounded-xl bg-canvas p-4 text-center text-sm text-muted">직접 고를 수 있는 {josa(labels.slot, "이/가")} 없습니다. 가게에서 정해 드립니다.</p>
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
                    ? `${josa(seat.name, "을/를")} 골랐습니다. (${seat.capacity}인석)`
                    : `원하는 ${josa(labels.slot, "을/를")} 누르세요. 고르지 않으면 가게에서 정해 드립니다.`}
                </p>
              </>
            )}
          </div>

          <div role="tabpanel" aria-label="기분" hidden={on !== "mood"} className={panel}>
            <span className="text-sm font-semibold">오늘은 어떤 기분인가요? (선택)</span>
            <div role="group" aria-label="기분" className="flex flex-wrap gap-2">
              {moods.map((m) => (
                <button
                  key={m}
                  type="button"
                  aria-pressed={mood === m}
                  onClick={() => setMood(mood === m ? null : m)}
                  className={`min-h-11 rounded-full border px-4 text-sm font-semibold ${mood === m ? "border-brand bg-brand text-white" : "border-line bg-surface"}`}
                >
                  {m}
                </button>
              ))}
            </div>
            <p className="text-xs text-muted">고르면 예약과 함께 가게에 전해집니다.</p>
          </div>

          <div role="tabpanel" aria-label={labels.menu} hidden={on !== "menu"} className={panel}>
            <span className="text-sm font-semibold">{person ? `받을 ${labels.menu} 고르기` : `${labels.menu} 미리 고르기 (선택)`}</span>
            {menu.length === 0 && (
              <p className="rounded-xl bg-canvas p-4 text-center text-sm text-muted">
                {chosen ? `${josa(chosen.name, "이/가")} 받는 ${josa(labels.menu, "이/가")} 아직 없습니다. 다른 분을 골라 주세요.` : `지금 받는 ${josa(labels.menu, "이/가")} 없습니다.`}
              </p>
            )}
            <MenuSearch count={menu.length} label={labels.menu} value={q} onChange={setQ} />
            {menu.length > 0 && found.length === 0 && <p className="rounded-xl bg-canvas p-4 text-center text-sm text-muted">찾는 {josa(labels.menu, "이/가")} 없습니다.</p>}
            <ul hidden={found.length === 0} className={`divide-y divide-line rounded-xl border border-line ${cls.scroll}`}>
              {found.map((m) => {
                const mine = sel.includes(m);
                return (
                  <li key={m.id} className="flex items-center gap-2 py-1.5 pl-3 pr-1.5">
                    {m.photo && <Thumb path={m.photo} alt={`${m.name} 사진`} className="size-12" />}
                    <span className="min-w-0 flex-1 text-sm">
                      <span className="block font-semibold">{m.name}</span>
                      <span className="text-muted tabular-nums">{won(m.price)}</span>
                    </span>
                    {person ? (
                      <button
                        type="button"
                        aria-pressed={mine}
                        aria-label={`${m.name} 고르기`}
                        onClick={() => setQty({ ...qty, [m.id]: mine ? 0 : 1 })}
                        className={`min-h-11 shrink-0 rounded-lg border px-3 text-sm font-semibold ${mine ? "border-brand bg-brand text-white" : "border-line bg-surface"}`}
                      >
                        {mine ? "선택됨" : "선택"}
                      </button>
                    ) : (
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
                    )}
                  </li>
                );
              })}
            </ul>
            <p className="text-xs text-muted" role="status">
              {order.length > 0
                ? `${person ? "고른 것" : "미리 고른 것"} 합계 ${won(total)}. 계산은 가게에서 합니다.`
                : person
                  ? `받고 싶은 ${josa(labels.menu, "을/를")} 하나 이상 골라 주세요.`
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
              const note = askNote(asks);
              if (book(b.id, { name: text("name"), partySize: party, scheduledAt: time, phone: text("phone"), note, caution: text("caution"), wantSlotId: seat?.id, wantAuto: !chosen && auto !== null, order, mood: mood ?? undefined, agreed: agree.length > 0 ? agree : undefined })) {
                e.currentTarget.reset();
                setPicked(null);
                setWanted(null);
                setQty({});
                setMood(null);
                setAgreed([]);
                // 고른 요청은 다음 예약(다른 가게 포함)에서 불러올 수 있게 남긴다
                if (note) {
                  try {
                    localStorage.setItem(ASKS_KEY, JSON.stringify(asks));
                  } catch {}
                  setLast(asks);
                }
                setAsks(NO_ASKS);
                setSkipped(0);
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
            <div role="group" aria-labelledby="ask-title" className="flex flex-col gap-2 text-sm">
              <div className="flex items-center justify-between gap-2">
                <span id="ask-title" className="text-muted">
                  사전 요청 (선택)
                </span>
                {last && (
                  <button
                    type="button"
                    className="min-h-11 text-sm font-semibold text-brand underline underline-offset-4"
                    onClick={() => {
                      const next = reuseAsks(last, chips);
                      setAsks(next);
                      setSkipped(last.chips.length - next.chips.length);
                    }}
                  >
                    이전 조건 불러오기
                  </button>
                )}
              </div>
              {chips.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {chips.map((c) => {
                    const on = asks.chips.includes(c);
                    return (
                      <button
                        key={c}
                        type="button"
                        aria-pressed={on}
                        onClick={() => setAsks({ ...asks, chips: on ? asks.chips.filter((x) => x !== c) : [...asks.chips, c] })}
                        className={`min-h-11 rounded-full border px-4 text-sm font-semibold ${on ? "border-brand bg-brand text-white" : "border-line bg-surface"}`}
                      >
                        {c}
                      </button>
                    );
                  })}
                </div>
              )}
              <input
                aria-label="사전 요청 한 줄"
                value={asks.text}
                onChange={(e) => setAsks({ ...asks, text: e.target.value })}
                maxLength={ASK_TEXT_MAX}
                placeholder={`예: ${labels.noteExample}`}
                className={cls.field}
              />
              {skipped > 0 && (
                <p className="text-xs text-muted" role="status">
                  이 가게에 없는 조건 {skipped}개는 빼고 불러왔습니다.
                </p>
              )}
            </div>
            <label className="flex flex-col gap-1 text-sm">
              <span className="text-muted">꼭 확인해야 할 점 (선택)</span>
              <input name="caution" maxLength={100} placeholder={`예: ${labels.cautionExample}`} className={cls.field} />
              <span className="text-xs text-muted">적어 두면 가게에서 확인한 뒤에만 준비를 마칠 수 있습니다.</span>
            </label>
            {agree.length > 0 && (
              <fieldset className="flex flex-col gap-1 rounded-xl border border-line p-3">
                <legend className="px-1 text-sm font-semibold">예약 전에 꼭 지켜 주세요 (필수)</legend>
                {agree.map((item) => (
                  <label key={item} className="flex min-h-11 items-center gap-3 text-sm">
                    <input
                      type="checkbox"
                      checked={agreed.includes(item)}
                      onChange={(e) => setAgreed(e.target.checked ? [...agreed, item] : agreed.filter((x) => x !== item))}
                      className="size-5 shrink-0 accent-brand"
                    />
                    <span>{item}</span>
                  </label>
                ))}
                {!allAgreed && <p className="text-xs text-muted">모든 항목에 체크하면 예약할 수 있습니다.</p>}
              </fieldset>
            )}
            <div className="flex gap-2">
              <button type="button" className={`${cls.plain} min-h-12 flex-1`} onClick={() => setTab(at - 1)}>
                이전
              </button>
              <button type="submit" disabled={!allAgreed} className={`${cls.primary} min-h-12 flex-[2] text-base disabled:bg-gray-300`}>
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
              <button type="button" disabled={!steps[at].ok} className={`${cls.primary} min-h-12 flex-[2] text-base disabled:bg-gray-300`} onClick={() => setTab(at + 1)}>
                다음
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}

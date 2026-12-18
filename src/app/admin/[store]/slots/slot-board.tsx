"use client";

import { useRef, useState } from "react";
import { KINDS } from "@/domain/business";
import { occupant, openRequests, REQUEST_LABEL, SLOT_LABEL, type Ops, type Slot } from "@/domain/ops";
import * as cls from "@/ui/classes";
import { fromNow, hhmm, josa } from "@/ui/format";
import { SLOT_ORDER, SLOT_STYLE } from "@/ui/status";
import { useDispatch, useOps } from "@/ui/store";
import { FloorPlan } from "@/ui/floor-plan";

export function SlotBoard() {
  const { ops, business, now, labels } = useOps();
  // 사람을 고르는 업종(미용실 등)에서는 예약 단위가 사람이라 한 번에 한 손님만 받는다
  const person = business ? KINDS[business.kind].booking === "person" : false;
  const dispatch = useDispatch();
  const [adding, setAdding] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [view, setView] = useState<"plan" | "list">("plan");
  const detail = useRef<HTMLElement>(null);

  if (!ops)
    return (
      <p className="rounded-2xl border border-line bg-surface p-8 text-center text-sm text-muted">
        현황을 불러오는 중입니다.
      </p>
    );

  const selected = ops.slots.find((s) => s.id === selectedId) ?? null;
  const select = (id: string) => {
    setSelectedId(id);
    // 휴대폰에서는 상세가 배치도 아래에 있어 화면 밖일 수 있다
    requestAnimationFrame(() => detail.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }));
  };

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-4 desktop:grid-cols-[minmax(0,1fr)_280px] xl:grid-cols-[minmax(0,1fr)_320px]">
      <section className="min-w-0 rounded-2xl border border-line bg-surface p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold">{labels.slot} 현황판</h2>
          <div className="flex flex-wrap items-center gap-2">
          <button type="button" className={cls.plain} onClick={() => setAdding(!adding)}>
            + {labels.slot} 추가
          </button>
          <div className="flex rounded-xl border border-line p-1" role="group" aria-label="보기 방식">
            {(["plan", "list"] as const).map((v) => (
              <button
                key={v}
                type="button"
                aria-pressed={view === v}
                onClick={() => setView(v)}
                className={`min-h-9 rounded-lg px-3 text-sm font-semibold ${view === v ? "bg-ink text-surface" : "text-muted"}`}
              >
                {v === "plan" ? "배치도" : "목록"}
              </button>
            ))}
          </div>
          </div>
        </div>
        {(adding || ops.slots.length === 0) && (
          <form
            className="mt-3 grid gap-3 rounded-xl bg-canvas p-3 tablet:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_auto] tablet:items-end"
            onSubmit={(e) => {
              e.preventDefault();
              const form = e.currentTarget;
              const f = new FormData(form);
              const name = String(f.get("name") ?? "");
              if (dispatch({ type: "add_slot", id: crypto.randomUUID(), name, capacity: Number(f.get("capacity")), note: String(f.get("note") ?? "") }, `${josa(name, "을/를")} 추가했습니다.`)) {
                form.reset();
                // 첫 자리를 넣은 뒤에도 이어서 추가할 수 있게 입력란을 열어 둔다
                setAdding(true);
              }
            }}
          >
            {ops.slots.length === 0 && (
              <p className="text-sm font-semibold tablet:col-span-3">
                아직 등록한 {josa(labels.slot, "이/가")} 없습니다. 이름을 넣어 추가하세요.
              </p>
            )}
            <label className="flex flex-col gap-1 text-sm">
              <span className="text-muted">이름</span>
              <input name="name" required maxLength={12} placeholder={person ? "예: 지수 디자이너" : "예: A-1"} className={cls.field} />
            </label>
            {person ? (
              <label className="flex flex-col gap-1 text-sm">
                <input type="hidden" name="capacity" value="1" />
                <span className="text-muted">전문 분야 (선택)</span>
                <input name="note" maxLength={20} placeholder="예: 컷, 펌" className={cls.field} />
              </label>
            ) : (
              <label className="flex flex-col gap-1 text-sm">
                <span className="text-muted">수용 인원</span>
                <input name="capacity" type="number" inputMode="numeric" min={1} max={99} defaultValue={2} required className={cls.field} />
              </label>
            )}
            <button type="submit" className={cls.primary}>
              추가
            </button>
          </form>
        )}
        <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
          {SLOT_ORDER.map((s) => (
            <li key={s} className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-full" style={{ background: SLOT_STYLE[s].stroke }} />
              {SLOT_LABEL[s]} {ops.slots.filter((x) => x.status === s).length}
            </li>
          ))}
        </ul>

        {view === "plan" ? (
          <div className="mt-3">
            <FloorPlan ops={ops} now={now} selectedId={selectedId} onSelect={select} />
          </div>
        ) : (
          <ul className="mt-3 grid grid-cols-2 gap-2 tablet:grid-cols-3">
            {ops.slots.map((slot) => {
              const st = SLOT_STYLE[slot.status];
              const guest = occupant(ops, slot.id);
              return (
                <li key={slot.id}>
                  <button
                    type="button"
                    aria-pressed={slot.id === selectedId}
                    onClick={() => select(slot.id)}
                    className="flex min-h-24 w-full flex-col items-start gap-1 rounded-xl border-2 p-3 text-left aria-pressed:ring-2 aria-pressed:ring-ink aria-pressed:ring-offset-1"
                    style={{ background: st.fill, borderColor: st.stroke }}
                  >
                    <span className="font-bold">{slot.name}</span>
                    <span className="text-xs font-semibold" style={{ color: st.text }}>
                      {SLOT_LABEL[slot.status]}
                    </span>
                    <span className="text-xs text-muted">
                      {guest ? `${guest.name} · ${guest.partySize}명` : `${slot.capacity}인석`}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <aside ref={detail} className="rounded-2xl border border-line bg-surface p-4" aria-label="선택한 항목">
        {selected ? (
          // 자리나 상태가 바뀌면 입력 중이던 값(사유, 확인 단계)을 비운다
          <SlotDetail key={selected.id + selected.status} ops={ops} slot={selected} now={now} />
        ) : (
          <p className="py-8 text-center text-sm text-muted">{josa(labels.slot, "을/를")} 누르면 상세와 할 수 있는 동작이 나옵니다.</p>
        )}
      </aside>
    </div>
  );
}

function SlotDetail({ ops, slot, now }: { ops: Ops; slot: Slot; now: number }) {
  const dispatch = useDispatch();
  const { labels } = useOps();
  const [party, setParty] = useState(Math.min(2, slot.capacity));
  const [blocking, setBlocking] = useState(false);
  const [reason, setReason] = useState("");
  const [confirmEnd, setConfirmEnd] = useState(false);

  const st = SLOT_STYLE[slot.status];
  const guest = occupant(ops, slot.id);
  const open = openRequests(ops, slot.id);
  const canBlock = slot.status === "available" || slot.status === "cleaning";

  const endUse = () => {
    if (open.length > 0 && !confirmEnd) return setConfirmEnd(true);
    dispatch({ type: "end_use", slotId: slot.id }, `${slot.name} 이용을 종료했습니다. 정리해 주세요.`);
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-xs text-muted">선택한 {labels.slot}</p>
          <h3 className="text-lg font-bold">
            {slot.name} <span className="text-sm font-normal text-muted">{slot.capacity}인석</span>
          </h3>
        </div>
        <span
          className="rounded-full border px-3 py-1 text-xs font-bold"
          style={{ background: st.fill, borderColor: st.stroke, color: st.text }}
        >
          {SLOT_LABEL[slot.status]}
        </span>
      </div>

      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 rounded-xl bg-canvas p-3 text-sm">
        <dt className="text-muted">{slot.status === "held" ? "예약 손님" : "이용자"}</dt>
        <dd className="text-right font-semibold">{guest ? `${guest.name} · ${guest.partySize}명` : "-"}</dd>
        {slot.status === "held" && guest?.scheduledAt && (
          <>
            <dt className="text-muted">예약 시간</dt>
            <dd className="text-right font-semibold">
              {hhmm(guest.scheduledAt)} ({fromNow(now, guest.scheduledAt)})
            </dd>
          </>
        )}
        {slot.status !== "available" && slot.status !== "held" && slot.since && (
          <>
            <dt className="text-muted">{SLOT_LABEL[slot.status]}</dt>
            <dd className="text-right font-semibold">
              {hhmm(slot.since)}부터 ({fromNow(now, slot.since)})
            </dd>
          </>
        )}
        {slot.blockedReason && (
          <>
            <dt className="text-muted">사유</dt>
            <dd className="text-right font-semibold">{slot.blockedReason}</dd>
          </>
        )}
        {slot.hidden && (
          <>
            <dt className="text-muted">손님 예약</dt>
            <dd className="text-right font-semibold">숨김 (현장에서만 씀)</dd>
          </>
        )}
        {guest?.mood && (
          <>
            <dt className="text-muted">기분</dt>
            <dd className="text-right">{guest.mood}</dd>
          </>
        )}
        {guest?.note && (
          <>
            <dt className="text-muted">메모</dt>
            <dd className="text-right">{guest.note}</dd>
          </>
        )}
      </dl>

      {guest?.caution && (
        <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm font-semibold text-red-700">
          ⚠ 주의사항: {guest.caution}
        </p>
      )}

      {open.length > 0 && (
        <div>
          <h4 className="text-xs font-semibold text-muted">끝나지 않은 {labels.request} {open.length}건</h4>
          <ul className="mt-1.5 flex flex-col gap-1.5">
            {open.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-2 rounded-lg border border-line px-3 py-2 text-sm">
                <span className="min-w-0 break-words">{r.text}</span>
                <span className="shrink-0 text-xs font-semibold text-muted">
                  {r.deferred ? "보류" : REQUEST_LABEL[r.status]}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex flex-col gap-2 border-t border-line pt-4">
        {slot.status === "available" && (
          <>
            <label className="flex items-center justify-between gap-3 text-sm">
              <span className="text-muted">인원</span>
              <input
                type="number"
                inputMode="numeric"
                min={1}
                max={99}
                value={party}
                onChange={(e) => setParty(Math.max(1, Number(e.target.value) || 1))}
                className="min-h-11 w-24 rounded-xl border border-line px-3 text-right"
              />
            </label>
            {party > slot.capacity && (
              <p className="text-xs font-semibold text-amber-700">{slot.capacity}인석보다 인원이 많습니다.</p>
            )}
            <button
              type="button"
              className={`w-full ${cls.primary}`}
              onClick={() =>
                dispatch(
                  { type: "seat_walk_in", slotId: slot.id, visitId: crypto.randomUUID(), partySize: party },
                  `${slot.name} 이용을 시작했습니다.`,
                )
              }
            >
              현장 손님 바로 착석
            </button>
          </>
        )}

        {slot.status === "held" && (
          <>
            {guest && (
              <button
                type="button"
                className={`w-full ${cls.primary}`}
                onClick={() =>
                  dispatch({ type: "confirm_arrival", visitId: guest.id }, `${guest.name} 님이 ${slot.name}에서 이용을 시작했습니다.`)
                }
              >
                손님 도착 · 이용 시작
              </button>
            )}
            <button
              type="button"
              className={`w-full ${cls.plain}`}
              onClick={() => dispatch({ type: "release_hold", slotId: slot.id }, `${slot.name} 홀드를 해제했습니다.`)}
            >
              홀드 해제
            </button>
          </>
        )}

        {slot.status === "occupied" && (
          <>
            {confirmEnd && (
              <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm font-semibold text-amber-800">
                끝나지 않은 {josa(labels.request, "이/가")} {open.length}건 있습니다. 그래도 종료할까요?
              </p>
            )}
            <button type="button" className={`w-full ${cls.primary}`} onClick={endUse}>
              {confirmEnd ? "그래도 이용 종료" : "이용 종료"}
            </button>
            {confirmEnd && (
              <button type="button" className={`w-full ${cls.plain}`} onClick={() => setConfirmEnd(false)}>
                취소
              </button>
            )}
          </>
        )}

        {slot.status === "cleaning" && (
          <button
            type="button"
            className={`w-full ${cls.primary}`}
            onClick={() => dispatch({ type: "finish_cleaning", slotId: slot.id }, `${slot.name} 정리를 마쳤습니다.`)}
          >
            정리 완료
          </button>
        )}

        <button
          type="button"
          aria-pressed={!!slot.hidden}
          className={`w-full ${cls.plain}`}
          onClick={() =>
            dispatch(
              { type: slot.hidden ? "show_slot" : "hide_slot", slotId: slot.id },
              slot.hidden ? `${josa(slot.name, "을/를")} 손님 예약에 다시 보입니다.` : `${josa(slot.name, "을/를")} 손님 예약에서 숨겼습니다. 현장에서는 그대로 씁니다.`,
            )
          }
        >
          {slot.hidden ? "손님 예약에 다시 보이기" : "손님 예약에서 숨기기"}
        </button>

        {slot.status === "blocked" && (
          <button
            type="button"
            className={`w-full ${cls.primary}`}
            onClick={() => dispatch({ type: "unblock_slot", slotId: slot.id }, `${slot.name} 잠금을 해제했습니다.`)}
          >
            잠금 해제
          </button>
        )}

        {canBlock &&
          (blocking ? (
            <form
              className="flex flex-col gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                dispatch({ type: "block_slot", slotId: slot.id, reason }, `${josa(slot.name, "을/를")} 이용 불가로 잠갔습니다.`);
              }}
            >
              <label className="flex flex-col gap-1 text-sm">
                <span className="text-muted">이용 불가 사유</span>
                <input
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  maxLength={60}
                  placeholder="예: 의자 수리 중"
                  className="min-h-11 rounded-xl border border-line px-3"
                />
              </label>
              <button type="submit" className={`w-full ${cls.danger}`}>
                잠금
              </button>
              <button type="button" className={`w-full ${cls.plain}`} onClick={() => setBlocking(false)}>
                취소
              </button>
            </form>
          ) : (
            <button type="button" className={`w-full ${cls.danger}`} onClick={() => setBlocking(true)}>
              이용 불가로 잠금
            </button>
          ))}
      </div>
    </div>
  );
}

"use client";

import { useState } from "react";
import { orderText, SLOT_LABEL, VISIT_LABEL, type Ops, type Slot, type Visit } from "@/domain/ops";
import type { VisitStatus } from "@/domain/transitions";
import * as cls from "@/ui/classes";
import { dayKey, fromNow, hhmm } from "@/ui/format";
import { useDispatch, useOps } from "@/ui/store";
import { FloorPlan } from "@/ui/floor-plan";

const FILTERS: { key: string; label: string; match: (s: VisitStatus) => boolean }[] = [
  { key: "all", label: "전체", match: () => true },
  { key: "expected", label: "방문 예정", match: (s) => s === "expected" },
  { key: "here", label: "도착·이용 중", match: (s) => s === "arrived" || s === "seated" },
  { key: "late", label: "지각·조율", match: (s) => s === "late" },
  { key: "gone", label: "노쇼·취소", match: (s) => s === "no_show" || s === "canceled" },
];

const BADGE: Record<VisitStatus, string> = {
  expected: "bg-gray-100 text-gray-700",
  late: "bg-amber-100 text-amber-800",
  arrived: "bg-blue-100 text-blue-800",
  seated: "bg-brand-soft text-brand",
  left: "bg-gray-100 text-gray-500",
  no_show: "bg-red-100 text-red-700",
  canceled: "bg-red-100 text-red-700",
};

const ACTIVE: VisitStatus[] = ["expected", "late", "arrived", "seated"];
const when = (v: Visit) => v.scheduledAt ?? v.arrivedAt ?? 0;

export function Visitors() {
  const { ops, now } = useOps();
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [form, setForm] = useState<"reserve" | "walk_in" | null>(null);
  const [assigning, setAssigning] = useState<string | null>(null);

  if (!ops) return <p className={`${cls.card} p-8 text-center text-sm text-muted`}>손님 목록을 불러오는 중입니다.</p>;

  const target = ops.visits.find((v) => v.id === assigning);
  if (target) return <AssignSlot ops={ops} now={now} visit={target} onClose={() => setAssigning(null)} />;

  // 오늘 날짜의 방문과, 날짜와 상관없이 아직 끝나지 않은 방문
  const today = ops.visits
    .filter((v) => ACTIVE.includes(v.status) || dayKey(when(v)) === dayKey(now))
    .sort((a, b) => when(a) - when(b));
  const q = query.trim();
  const shown = today.filter(
    (v) =>
      FILTERS.find((f) => f.key === filter)!.match(v.status) &&
      (!q || v.name.includes(q) || (v.phone ?? "").replaceAll("-", "").includes(q.replaceAll("-", ""))),
  );

  return (
    <div className="flex flex-col gap-4">
      <section className={`${cls.card} flex flex-col gap-3`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold">오늘 온 손님</h2>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={cls.plain} onClick={() => setForm(form === "reserve" ? null : "reserve")}>
              + 예약 등록
            </button>
            <button type="button" className={cls.primary} onClick={() => setForm(form === "walk_in" ? null : "walk_in")}>
              + 현장 바로 등록
            </button>
          </div>
        </div>
        {form && (
          <VisitForm
            key={form}
            source={form === "reserve" ? "reservation" : "walk_in"}
            onDone={(id) => {
              setForm(null);
              // 현장 손님은 등록하자마자 자리를 고른다 (등록부터 배정까지 3번의 탭)
              if (form === "walk_in") setAssigning(id);
            }}
            onCancel={() => setForm(null)}
          />
        )}
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="이름 또는 전화번호 뒷자리로 찾기"
          aria-label="손님 찾기"
          className={cls.field}
        />
        <div className="flex flex-wrap gap-2" role="group" aria-label="상태로 걸러 보기">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              aria-pressed={filter === f.key}
              onClick={() => setFilter(f.key)}
              className={`min-h-11 rounded-xl border px-3 text-sm font-semibold ${
                filter === f.key ? "border-ink bg-ink text-surface" : "border-line bg-surface"
              }`}
            >
              {f.label} <span className="tabular-nums opacity-75">{today.filter((v) => f.match(v.status)).length}</span>
            </button>
          ))}
        </div>
      </section>

      {shown.length === 0 ? (
        <p className={`${cls.card} p-8 text-center text-sm text-muted`}>해당하는 손님이 없습니다.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {shown.map((v) => (
            <VisitCard key={v.id} ops={ops} now={now} visit={v} onAssign={() => setAssigning(v.id)} />
          ))}
        </ul>
      )}
    </div>
  );
}

function VisitCard({ ops, now, visit: v, onAssign }: { ops: Ops; now: number; visit: Visit; onAssign: () => void }) {
  const dispatch = useDispatch();
  const { labels } = useOps();
  const slot = v.slotId && v.status !== "left" ? ops.slots.find((s) => s.id === v.slotId) : undefined;
  // 손님이 앱에서 고른 자리. 아직 배정 전일 때만 보여 준다.
  const want = !slot && v.wantSlotId && v.status !== "left" ? ops.slots.find((s) => s.id === v.wantSlotId) : undefined;
  const overdue = v.status === "expected" && v.scheduledAt != null && v.scheduledAt < now;
  const waiting = v.status === "expected" || v.status === "late";

  return (
    <li className={`${cls.card} flex flex-col gap-3 desktop:flex-row desktop:items-center desktop:justify-between`}>
      <div className="flex min-w-0 flex-col gap-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-bold tabular-nums">
            {/* 다른 날짜의 예약이 오늘 것으로 보이지 않게 날짜를 붙인다 */}
            {dayKey(when(v)) !== dayKey(now) && `${dayKey(when(v)).slice(5).replace("-", "/")} `}
            {hhmm(when(v))}
          </span>
          <span className="font-bold">{v.name}</span>
          <span className="rounded-lg bg-canvas px-2 py-0.5 text-xs font-medium">{v.partySize}명</span>
          <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${BADGE[v.status]}`}>{VISIT_LABEL[v.status]}</span>
          {v.source === "walk_in" && <span className="text-xs text-muted">현장 방문</span>}
          {slot && (
            <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
              {slot.name} {v.status === "seated" ? "이용 중" : "홀드"}
            </span>
          )}
          {want && (
            <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-semibold text-blue-800">
              {v.wantAuto ? `자동으로 정한 ${labels.slot} ${want.name}` : `손님이 고른 ${labels.slot} ${want.name}`}
            </span>
          )}
          {overdue && (
            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
              예약 시간 {fromNow(now, v.scheduledAt!).replace("째", "")} 지남
            </span>
          )}
        </div>
        {v.order && (
          <p className="break-words text-sm font-medium">
            미리 고른 {labels.menu}: {orderText(v.order)}
          </p>
        )}
        {v.mood && <p className="text-sm">기분: {v.mood}</p>}
        {v.agreed && <p className="text-sm text-muted">예약 전 약속 {v.agreed.length}개에 모두 동의함</p>}
        {v.note && <p className="break-words text-sm text-muted">{v.note}</p>}
        {v.caution && (
          <p className="self-start rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700">
            ⚠ {v.caution}
          </p>
        )}
      </div>

      <div className="flex shrink-0 flex-wrap gap-2">
        {(waiting || v.status === "no_show") && (
          <button
            type="button"
            className={cls.primary}
            onClick={() =>
              dispatch(
                { type: "confirm_arrival", visitId: v.id },
                slot ? `${v.name} 님이 ${slot.name}에서 이용을 시작했습니다.` : `${v.name} 님 도착을 확인했습니다. ${labels.slot}을(를) 배정해 주세요.`,
              )
            }
          >
            방문 확인
          </button>
        )}
        {want?.status === "available" && (waiting || v.status === "arrived") && (
          <button
            type="button"
            className={cls.plain}
            onClick={() =>
              dispatch(
                { type: "assign_slot", visitId: v.id, slotId: want.id },
                waiting ? `${want.name}을(를) ${v.name} 님 자리로 홀드했습니다.` : `${v.name} 님이 ${want.name}에서 이용을 시작했습니다.`,
              )
            }
          >
            {v.wantAuto ? `${want.name} 배정` : `고른 ${want.name} 배정`}
          </button>
        )}
        {(waiting || v.status === "arrived") && (
          <button type="button" className={cls.plain} onClick={onAssign}>
            {slot ? `${labels.slot} 변경` : `${labels.slot} 배정`}
          </button>
        )}
        {v.status === "expected" && (
          <button type="button" className={cls.plain} onClick={() => dispatch({ type: "mark_late", visitId: v.id }, `${v.name} 님을 지각·조율로 표시했습니다.`)}>
            지각 표시
          </button>
        )}
        {waiting && (
          <button type="button" className={cls.danger} onClick={() => dispatch({ type: "mark_no_show", visitId: v.id }, `${v.name} 님을 노쇼로 처리했습니다.`)}>
            노쇼
          </button>
        )}
        {(waiting || v.status === "arrived") && (
          <button type="button" className={cls.danger} onClick={() => dispatch({ type: "cancel_visit", visitId: v.id }, `${v.name} 님 방문을 취소했습니다.`)}>
            취소
          </button>
        )}
      </div>
    </li>
  );
}

function VisitForm({
  source,
  onDone,
  onCancel,
}: {
  source: "reservation" | "walk_in";
  onDone: (visitId: string) => void;
  onCancel: () => void;
}) {
  const dispatch = useDispatch();
  const { labels } = useOps();
  const reserve = source === "reservation";
  return (
    <form
      className="grid gap-3 rounded-xl bg-canvas p-3 tablet:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const text = (k: string) => String(f.get(k) ?? "");
        const id = crypto.randomUUID();
        const at = text("at");
        const ok = dispatch(
          {
            type: "add_visit",
            id,
            source,
            name: text("name"),
            partySize: Number(text("party")),
            phone: text("phone"),
            note: text("note"),
            caution: text("caution"),
            // 기기의 시간대로 해석한다. 매장 기기는 한국 시간으로 맞춰져 있다고 본다.
            scheduledAt: at ? new Date(at).getTime() : undefined,
          },
          reserve ? "예약을 등록했습니다." : `현장 손님을 등록했습니다. ${labels.slot}을(를) 골라 주세요.`,
        );
        if (ok) onDone(id);
      }}
    >
      <label className="flex flex-col gap-1 text-sm">
        <span className="text-muted">{reserve ? "예약자 이름" : "이름 또는 식별 메모 (선택)"}</span>
        <input name="name" required={reserve} maxLength={40} className={cls.field} />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        <span className="text-muted">인원</span>
        <input name="party" type="number" inputMode="numeric" min={1} max={99} defaultValue={2} required className={cls.field} />
      </label>
      {reserve && (
        <>
          <label className="flex flex-col gap-1 text-sm">
            <span className="text-muted">예약 날짜·시간</span>
            <input name="at" type="datetime-local" required className={cls.field} />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            <span className="text-muted">전화번호 (선택)</span>
            <input name="phone" type="tel" inputMode="tel" maxLength={20} className={cls.field} />
          </label>
        </>
      )}
      <label className="flex flex-col gap-1 text-sm">
        <span className="text-muted">메모 (선택)</span>
        <input name="note" maxLength={100} placeholder="예: 창가 희망" className={cls.field} />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        <span className="font-semibold text-red-700">⚠ 주의사항 (선택)</span>
        <input name="caution" maxLength={100} placeholder={`예: ${labels.cautionExample}`} className={cls.field} />
      </label>
      <div className="flex gap-2 tablet:col-span-2 tablet:justify-end">
        <button type="button" className={cls.plain} onClick={onCancel}>
          닫기
        </button>
        <button type="submit" className={cls.primary}>
          {reserve ? "예약 등록" : "도착으로 등록"}
        </button>
      </div>
    </form>
  );
}

/** 배치도에서 자리를 골라 배정한다. 인원보다 작은 자리는 한 번 더 확인받는다. */
function AssignSlot({ ops, now, visit, onClose }: { ops: Ops; now: number; visit: Visit; onClose: () => void }) {
  const dispatch = useDispatch();
  const { labels } = useOps();
  const [small, setSmall] = useState<Slot | null>(null);
  const hold = visit.status === "expected" || visit.status === "late";

  const assign = (slot: Slot) => {
    const done = hold ? `${slot.name}을(를) ${visit.name} 님 자리로 홀드했습니다.` : `${visit.name} 님이 ${slot.name}에서 이용을 시작했습니다.`;
    if (dispatch({ type: "assign_slot", visitId: visit.id, slotId: slot.id }, done)) onClose();
  };
  const pick = (slotId: string) => {
    const slot = ops.slots.find((s) => s.id === slotId)!;
    if (slot.capacity < visit.partySize) setSmall(slot);
    else assign(slot);
  };

  return (
    <section className={`${cls.card} flex flex-col gap-3`} aria-label={`${labels.slot} 배정`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold">
            {visit.name} 님 · {visit.partySize}명 {labels.slot} {hold ? "홀드" : "배정"}
          </h2>
          <p className="text-sm text-muted">
            {SLOT_LABEL.available} 상태인 {labels.slot}을(를) 누르면 바로 {hold ? "홀드" : "배정"}됩니다.
          </p>
        </div>
        <button type="button" className={cls.plain} onClick={onClose}>
          나중에 배정
        </button>
      </div>
      {visit.caution && (
        <p className="self-start rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700">⚠ {visit.caution}</p>
      )}
      {small && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 p-3">
          <p className="text-sm font-semibold text-amber-800">
            {small.name}은(는) {small.capacity}인석입니다. {visit.partySize}명을 배정할까요?
          </p>
          <div className="flex gap-2">
            <button type="button" className={cls.plain} onClick={() => setSmall(null)}>
              다른 곳
            </button>
            <button type="button" className={cls.primary} onClick={() => assign(small)}>
              그래도 배정
            </button>
          </div>
        </div>
      )}
      {ops.slots.some((s) => s.status === "available") ? (
        <FloorPlan ops={ops} now={now} selectedId={small?.id ?? visit.wantSlotId ?? null} onSelect={pick} selectable={(s) => s.status === "available"} />
      ) : (
        <p className="rounded-xl bg-canvas p-6 text-center text-sm text-muted">
          지금 배정할 수 있는 빈 {labels.slot}이(가) 없습니다. 정리 중인 곳을 먼저 마쳐 주세요.
        </p>
      )}
    </section>
  );
}

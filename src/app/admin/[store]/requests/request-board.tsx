"use client";

import { useState } from "react";
import { DELAY_MIN, isDelayed, occupant, REQUEST_LABEL, SLOT_LABEL, type Ops, type Request } from "@/domain/ops";
import * as cls from "@/ui/classes";
import { ago } from "@/ui/format";
import { useDispatch, useOps } from "@/ui/store";

const isOpen = (r: Request) => r.status === "received" || r.status === "in_progress";

export function RequestBoard() {
  const { ops, now, labels } = useOps();
  const dispatch = useDispatch();
  const [adding, setAdding] = useState(false);

  if (!ops) return <p className={`${cls.card} p-8 text-center text-sm text-muted`}>목록을 불러오는 중입니다.</p>;

  const slotName = (id: string | null) => ops.slots.find((s) => s.id === id)?.name ?? "공통";
  const oldest = (a: Request, b: Request) => a.createdAt - b.createdAt;
  const active = ops.requests.filter((r) => isOpen(r) && !r.deferred).sort(oldest);
  const deferred = ops.requests.filter((r) => isOpen(r) && r.deferred).sort(oldest);
  const done = ops.requests
    .filter((r) => r.status === "done")
    .sort((a, b) => (b.doneAt ?? 0) - (a.doneAt ?? 0))
    .slice(0, 5);

  return (
    <div className="flex flex-col gap-4">
      <section className={`${cls.card} flex flex-col gap-3`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold">할 일·{labels.request}</h2>
            <p className="text-sm text-muted">
              접수 후 {DELAY_MIN.start}분 안에 시작, 시작 후 {DELAY_MIN.finish}분 안에 완료하지 않으면 지연으로 표시합니다.
            </p>
          </div>
          <button type="button" className={cls.primary} onClick={() => setAdding(!adding)}>
            + 새 {labels.request}
          </button>
        </div>
        {adding && <RequestForm ops={ops} onDone={() => setAdding(false)} />}
      </section>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 desktop:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <section className="flex flex-col gap-3" aria-label="지금 처리할 것">
          <h3 className="text-sm font-bold">지금 처리할 것 {active.length}건</h3>
          {active.length === 0 ? (
            <p className={`${cls.card} p-8 text-center text-sm text-muted`}>지금 처리할 것이 없습니다.</p>
          ) : (
            active.map((r) => <ActiveCard key={r.id} r={r} now={now} slot={slotName(r.slotId)} />)
          )}
        </section>

        <div className="flex flex-col gap-4">
          <section className="flex flex-col gap-2 rounded-2xl border border-amber-200 bg-amber-50 p-4" aria-label="나중에 처리 대기열">
            <h3 className="text-sm font-bold text-amber-900">나중에 처리 대기열 {deferred.length}건</h3>
            <p className="text-xs text-amber-800">지금 손을 뗄 수 없을 때 보류한 일이 사라지지 않고 여기에 남습니다.</p>
            {deferred.map((r) => (
              <div key={r.id} className="flex flex-col gap-2 rounded-xl border border-amber-200 bg-surface p-3">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-bold">{slotName(r.slotId)}</span>
                  <span className="text-muted">{ago(now, r.createdAt)}</span>
                </div>
                <p className="break-words text-sm font-medium">{r.text}</p>
                {r.check && !r.check.checkedAt && (
                  <p className="text-xs font-semibold text-red-700">⚠ 필수 확인 필요: {r.check.text}</p>
                )}
                <button
                  type="button"
                  className={cls.plain}
                  onClick={() => dispatch({ type: "set_deferred", requestId: r.id, deferred: false }, "지금 처리할 목록으로 올렸습니다.")}
                >
                  지금 처리로 올리기
                </button>
              </div>
            ))}
          </section>

          <section className={`${cls.card} flex flex-col gap-2`} aria-label="최근 완료">
            <h3 className="text-sm font-bold text-muted">최근 완료 {done.length}건</h3>
            {done.length === 0 ? (
              <p className="text-sm text-muted">아직 완료한 것이 없습니다.</p>
            ) : (
              <ul className="flex flex-col divide-y divide-line">
                {done.map((r) => (
                  <li key={r.id} className="flex items-center justify-between gap-2 py-2 text-sm text-muted">
                    <span className="min-w-0 break-words">
                      {slotName(r.slotId)} · {r.text}
                    </span>
                    <span className="shrink-0 text-xs">{r.doneAt ? ago(now, r.doneAt) : ""}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

function ActiveCard({ r, now, slot }: { r: Request; now: number; slot: string }) {
  const dispatch = useDispatch();
  const [confirmCancel, setConfirmCancel] = useState(false);
  const locked = Boolean(r.check) && !r.check?.checkedAt;
  const delayed = isDelayed(r, now);

  return (
    <article className={`${cls.card} flex flex-col gap-3 ${delayed || locked ? "border-red-300" : ""}`}>
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-lg bg-ink px-2.5 py-0.5 text-xs font-bold text-surface">{slot}</span>
        <span
          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
            r.status === "in_progress" ? "bg-amber-100 text-amber-800" : "bg-blue-100 text-blue-800"
          }`}
        >
          {REQUEST_LABEL[r.status]}
        </span>
        {delayed && <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-bold text-red-700">지연</span>}
        <span className="text-xs text-muted">{ago(now, r.createdAt)}</span>
      </div>
      <p className="break-words font-bold">{r.text}</p>

      {r.check && (
        <label
          className={`flex min-h-11 items-center gap-2.5 rounded-xl border px-3 py-2 text-sm font-semibold ${
            locked ? "border-red-200 bg-red-50 text-red-800" : "border-emerald-200 bg-emerald-50 text-emerald-900"
          }`}
        >
          <input
            type="checkbox"
            className="size-5 accent-brand"
            checked={!locked}
            disabled={!locked}
            onChange={() => dispatch({ type: "check_request", requestId: r.id }, "필수 확인을 체크했습니다.")}
          />
          <span>
            ⚠ 필수 확인: {r.check.text} {locked ? "(체크해야 완료할 수 있습니다)" : "(확인함)"}
          </span>
        </label>
      )}

      <div className="flex flex-wrap gap-2">
        {r.status === "received" && (
          <button type="button" className={cls.plain} onClick={() => dispatch({ type: "start_request", requestId: r.id }, "진행을 시작했습니다.")}>
            진행 시작
          </button>
        )}
        <button type="button" className={cls.primary} onClick={() => dispatch({ type: "complete_request", requestId: r.id }, "완료 처리했습니다.")}>
          완료
        </button>
        <button
          type="button"
          className={cls.plain}
          onClick={() => dispatch({ type: "set_deferred", requestId: r.id, deferred: true }, "나중에 처리 대기열로 보냈습니다.")}
        >
          나중에 처리
        </button>
        {confirmCancel ? (
          <>
            <button type="button" className={cls.danger} onClick={() => dispatch({ type: "cancel_request", requestId: r.id }, "취소했습니다.")}>
              정말 취소
            </button>
            <button type="button" className={cls.plain} onClick={() => setConfirmCancel(false)}>
              아니오
            </button>
          </>
        ) : (
          <button type="button" className={cls.danger} onClick={() => setConfirmCancel(true)}>
            취소
          </button>
        )}
      </div>
    </article>
  );
}

function RequestForm({ ops, onDone }: { ops: Ops; onDone: () => void }) {
  const dispatch = useDispatch();
  const { labels } = useOps();
  const firstInUse = ops.slots.find((s) => s.status === "occupied")?.id ?? "";
  return (
    <form
      className="grid gap-3 rounded-xl bg-canvas p-3 tablet:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const deferred = f.get("deferred") === "on";
        const ok = dispatch(
          {
            type: "add_request",
            id: crypto.randomUUID(),
            slotId: String(f.get("slot") ?? "") || null,
            text: String(f.get("text") ?? ""),
            check: String(f.get("check") ?? "") || undefined,
            deferred,
          },
          deferred ? "나중에 처리 대기열에 넣었습니다." : "접수했습니다.",
        );
        if (ok) onDone();
      }}
    >
      <label className="flex flex-col gap-1 text-sm">
        <span className="text-muted">대상 {labels.slot}</span>
        <select name="slot" defaultValue={firstInUse} className={cls.field}>
          <option value="">공통 (전화 문의 등 {labels.slot}과 무관한 일)</option>
          {ops.slots.map((s) => {
            const guest = occupant(ops, s.id);
            return (
              <option key={s.id} value={s.id}>
                {s.name} · {guest ? `${guest.name} ${guest.partySize}명` : SLOT_LABEL[s.status]}
              </option>
            );
          })}
        </select>
      </label>
      <label className="flex flex-col gap-1 text-sm">
        <span className="text-muted">내용</span>
        <input name="text" required maxLength={100} placeholder={`예: ${labels.requestExample}`} className={cls.field} />
      </label>
      <label className="flex flex-col gap-1 text-sm tablet:col-span-2">
        <span className="font-semibold text-red-700">⚠ 완료 전 필수 확인 (선택)</span>
        <input name="check" maxLength={100} placeholder="적으면 확인을 체크하기 전에는 완료할 수 없습니다" className={cls.field} />
        <span className="text-xs text-muted">주의사항이 있는 손님의 {labels.request}에는 비워 둬도 자동으로 걸립니다.</span>
      </label>
      <label className="flex min-h-11 items-center gap-2 text-sm font-semibold text-amber-800">
        <input type="checkbox" name="deferred" className="size-5 accent-amber-600" />
        지금은 바쁨: 나중에 처리 대기열로 보내기
      </label>
      <div className="flex gap-2 tablet:justify-end">
        <button type="button" className={cls.plain} onClick={onDone}>
          닫기
        </button>
        <button type="submit" className={cls.primary}>
          접수
        </button>
      </div>
    </form>
  );
}

"use client";

// 업체 관리 화면의 첫 화면 모드 선택과 큰글씨 간편 모드 (요청서 3장, 시니어 점주용).
// 화면 전체를 덮어 관리자 머리글의 작은 글씨까지 가린다. 모든 글씨 20pt(27px) 이상, 주요 버튼 64px 이상.
import { useEffect, useState } from "react";
import { bookingClosed, dayClosed, pausedUntil, PAUSE_MIN, upcomingToday, VISIT_LABEL, type Visit } from "@/domain/ops";
import { setAdminMode } from "./admin-mode";
import { OfflineBackup } from "./backup";
import { spokenTime } from "./format";
import { Icon } from "./icons";
import { Logo } from "./logo";
import { useDispatch, useOps } from "./store";

const big = "text-[27px] leading-snug";
const card = "flex min-h-[120px] w-full items-center gap-4 rounded-2xl border-2 border-line bg-surface p-5 text-left hover:border-brand focus-visible:border-brand focus-visible:outline-none";

/** 처음 들어왔을 때 어떤 화면으로 볼지 고른다. 고른 값은 이 기기에 남는다. */
export function ModePicker() {
  return (
    <div className="fixed inset-0 z-10 overflow-y-auto bg-canvas">
      <div className="mx-auto flex min-h-full w-full max-w-2xl flex-col justify-center gap-5 px-5 py-10">
        <Logo className="h-14 self-center" />
        <h1 className="text-center text-[28px] font-extrabold leading-snug">
          반갑습니다!
          <br />
          어떤 화면으로 시작하시겠어요?
        </h1>
        <button type="button" className={card} onClick={() => setAdminMode("normal")}>
          <Icon name="grid" className="size-10 shrink-0 text-muted" />
          <span className="flex flex-col gap-1">
            <span className="text-[22px] font-bold">
              일반 상세 모드 <span className="text-base font-semibold text-muted">기본 버전</span>
            </span>
            <span className="text-base text-muted">방문 손님, 자리, 요청, 메뉴, 결산까지 꼼꼼하게 관리할 수 있는 화면입니다.</span>
          </span>
        </button>
        <button type="button" className={card} onClick={() => setAdminMode("senior")}>
          <Icon name="search" className="size-12 shrink-0 text-brand" />
          <span className="flex flex-col gap-1">
            <span className="text-[27px] font-bold">
              큰글씨 간편 모드 <span className="text-lg font-semibold text-muted">시니어 3초 버전</span>
            </span>
            <span className="text-lg text-muted">글씨가 크고 버튼이 단순해서 오늘 예약 확인과 긴급 예약 잠그기만 바로 할 수 있는 화면입니다.</span>
          </span>
        </button>
        <p className="text-center text-sm text-muted">고른 화면은 이 기기에 기억해 두고, 화면 위쪽 버튼으로 언제든 바꿀 수 있습니다.</p>
      </div>
    </div>
  );
}

/** 큰글씨 간편 모드: 예약 받는 중인지, 오늘 남은 예약, 손님에게 전화, 1시간 예약 잠그기 */
export function SeniorView() {
  const { business, ops, now } = useOps();
  const dispatch = useDispatch();
  const [undo, setUndo] = useState(false);
  // 잠근 뒤 5초 동안만 "다시 열기"를 크게 띄운다
  useEffect(() => {
    if (!undo) return;
    const timer = setTimeout(() => setUndo(false), 5000);
    return () => clearTimeout(timer);
  }, [undo]);
  if (!business || !ops) return null;

  const list = upcomingToday(ops, now);
  const closed = bookingClosed(ops, now);
  const until = dayClosed(ops, now) ? null : pausedUntil(ops, now);
  const seat = (v: Visit) => ops.slots.find((s) => s.id === (v.slotId ?? v.wantSlotId))?.name;

  return (
    <div className={`fixed inset-0 z-10 flex flex-col bg-canvas ${big}`}>
      <header className="border-b-2 border-line bg-surface px-4 py-3">
        <div className="mx-auto flex w-full max-w-3xl flex-wrap items-center gap-x-5 gap-y-3">
          <span className={`inline-flex items-center gap-2 rounded-full px-4 py-1 font-bold ${closed ? "bg-red-100 text-red-700" : "bg-green-100 text-green-800"}`}>
            <span aria-hidden className={`size-4 rounded-full ${closed ? "bg-red-600" : "bg-green-600"}`} />
            {closed ? (until ? `${spokenTime(until)}까지 예약 잠김` : "오늘 예약 잠김") : "지금 예약 받는 중"}
          </span>
          <span>
            오늘 남은 예약 <strong>{list.length}팀</strong>
          </span>
          <button type="button" className="ml-auto min-h-16 rounded-2xl border-2 border-line px-5 font-bold hover:bg-canvas" onClick={() => setAdminMode("normal")}>
            일반 화면으로 돌아가기
          </button>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto px-4 py-5">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 pb-6">
          <h1 className="font-extrabold">{business.name} 오늘 예약</h1>
          {/* 연결이 끊기면 큰글씨 화면에서도 바로 종이 백업을 할 수 있게 한다 */}
          <OfflineBackup />
          {list.length === 0 && <p className="rounded-2xl border-2 border-dashed border-line p-6 text-center text-muted">오늘 남은 예약이 없습니다.</p>}
          {list.map((v) => (
            <article key={v.id} className="flex flex-col gap-3 rounded-2xl border-2 border-line bg-surface p-5">
              <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className={`rounded-lg px-3 font-bold ${v.status === "late" ? "bg-amber-100 text-amber-800" : "bg-brand-soft text-brand"}`}>
                  {v.status === "late" ? VISIT_LABEL.late : "확정됨"}
                </span>
                <strong>{spokenTime(v.scheduledAt!)}</strong>
              </p>
              <p>
                {v.partySize}명{seat(v) ? `, ${seat(v)}` : ""}
              </p>
              <p>손님: {v.name}</p>
              {v.phone ? (
                <a href={`tel:${v.phone.replace(/[^\d+]/g, "")}`} className="flex min-h-16 flex-wrap items-center justify-center gap-x-3 rounded-2xl bg-brand px-4 py-2 font-bold text-white hover:bg-brand-dark">
                  <span>손님에게 전화 걸기</span>
                  <span className="font-semibold">{v.phone}</span>
                </a>
              ) : (
                <p className="text-muted">연락처를 남기지 않은 손님입니다.</p>
              )}
            </article>
          ))}
        </div>
      </main>

      <footer className="border-t-2 border-line bg-surface px-4 pt-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
        <div className="mx-auto w-full max-w-3xl">
          {closed ? (
            <button type="button" className="min-h-[72px] w-full rounded-2xl bg-brand px-4 font-bold text-white hover:bg-brand-dark" onClick={() => dispatch({ type: "open_booking" }, "앱 예약을 다시 열었습니다.")}>
              예약 다시 받기
            </button>
          ) : (
            <button
              type="button"
              className="flex min-h-[72px] w-full flex-col items-center justify-center rounded-2xl bg-red-600 px-4 py-2 font-bold text-white hover:bg-red-700"
              onClick={() => {
                if (dispatch({ type: "pause_booking" }, `${PAUSE_MIN / 60}시간 동안 앱 예약을 막았습니다.`)) setUndo(true);
              }}
            >
              <span>지금 손님이 꽉 찼어요</span>
              <span>1시간 예약 잠그기</span>
            </button>
          )}
        </div>
      </footer>

      {undo && (
        <div role="alertdialog" aria-modal="true" aria-labelledby="undo-title" className="fixed inset-0 z-30 grid place-items-center bg-black/50 p-4">
          <div className="flex w-full max-w-lg flex-col gap-5 rounded-3xl bg-surface p-6 text-center">
            <p id="undo-title" className="text-[32px] font-extrabold">
              예약을 막았습니다!
            </p>
            <p>실수하셨으면 [다시 열기]를 누르세요.</p>
            <button
              type="button"
              autoFocus
              className="min-h-[72px] rounded-2xl bg-brand font-bold text-white hover:bg-brand-dark"
              onClick={() => {
                dispatch({ type: "resume_booking" }, "앱 예약을 다시 열었습니다.");
                setUndo(false);
              }}
            >
              다시 열기
            </button>
            <button type="button" className="min-h-16 rounded-2xl border-2 border-line font-bold hover:bg-canvas" onClick={() => setUndo(false)}>
              그대로 잠가 두기
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// 화면이 구독하는 운영 상태. 지금은 브라우저 메모리의 예시 데이터이고,
// Supabase를 붙이면 이 파일만 서버 API 호출과 실시간 구독으로 바꾼다.
import { useSyncExternalStore } from "react";
import { applyCommand, type Command, type Ops } from "@/domain/ops";
import { sampleOps } from "@/domain/sample";

type Notice = { text: string; bad: boolean };
type Snapshot = { ops: Ops | null; now: number; notice: Notice | null };

const EMPTY: Snapshot = { ops: null, now: 0, notice: null };
let snapshot = EMPTY;
const listeners = new Set<() => void>();
let clock: ReturnType<typeof setInterval> | undefined;
let noticeTimer: ReturnType<typeof setTimeout> | undefined;

function set(next: Partial<Snapshot>) {
  snapshot = { ...snapshot, ...next };
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (!snapshot.ops) {
    // 첫 구독(브라우저에서만 일어난다) 때 예시 데이터를 만든다
    const now = Date.now();
    snapshot = { ops: sampleOps(now), now, notice: null };
  }
  // 경과 시간 표시를 위해 30초마다 현재 시각을 갱신한다
  clock ??= setInterval(() => set({ now: Date.now() }), 30_000);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      clearInterval(clock);
      clock = undefined;
    }
  };
}

export function useOps(): Snapshot {
  return useSyncExternalStore(subscribe, () => snapshot, () => EMPTY);
}

/** 동작을 적용하고 결과를 알림으로 보여 준다. 성공하면 true. */
export function dispatch(cmd: Command, done: string): boolean {
  if (!snapshot.ops) return false;
  const now = Date.now();
  const result = applyCommand(snapshot.ops, cmd, now);
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => set({ notice: null }), 3200);
  if (result.ok) set({ ops: result.ops, now, notice: { text: done, bad: false } });
  else set({ notice: { text: result.error, bad: true } });
  return result.ok;
}

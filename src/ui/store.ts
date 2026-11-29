"use client";

// 화면이 구독하는 플랫폼 상태: 업체 목록과 업체별 운영 데이터.
// 지금은 브라우저 메모리의 예시 데이터이고, Supabase를 붙이면 이 파일만
// 서버 API 호출과 실시간 구독으로 바꾼다.
import { createContext, useCallback, useContext, useSyncExternalStore } from "react";
import { KINDS, type Banner, type Business, type BusinessKind, type Labels, type Review } from "@/domain/business";
import { applyCommand, type Command, type Ops } from "@/domain/ops";
import { emptyOps, sampleBanners, samplePlatform } from "@/domain/sample";

export type Entry = { business: Business; ops: Ops; reviews: Review[] };
type Notice = { text: string; bad: boolean };
type Snapshot = {
  entries: Entry[] | null;
  now: number;
  notice: Notice | null;
  banners: Banner[];
  /** 이 손님이 저장한 업체 ID. 로그인이 생기면 계정에 묶는다. */
  saved: string[];
};

const EMPTY: Snapshot = { entries: null, now: 0, notice: null, banners: [], saved: [] };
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
  if (!snapshot.entries) {
    // 첫 구독(브라우저에서만 일어난다) 때 예시 데이터를 만든다
    const now = Date.now();
    snapshot = { ...EMPTY, entries: samplePlatform(now), now, banners: sampleBanners };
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

function notify(text: string, bad: boolean): Notice {
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => set({ notice: null }), 3200);
  return { text, bad };
}

/** 플랫폼 전체: 업체 목록 */
export function usePlatform(): Snapshot {
  return useSyncExternalStore(subscribe, () => snapshot, () => EMPTY);
}

export function addBusiness(name: string, kind: BusinessKind, area = "", intro = ""): string | null {
  if (!snapshot.entries) return null;
  if (!name.trim()) {
    set({ notice: notify("업체 이름을 입력하세요.", true) });
    return null;
  }
  const id = `b-${crypto.randomUUID().slice(0, 8)}`;
  const business: Business = { id, name: name.trim(), kind, area: area.trim(), intro: intro.trim(), tags: [], hours: { open: 11, close: 21 } };
  set({
    entries: [...snapshot.entries, { business, ops: emptyOps(), reviews: [] }],
    notice: notify(`${business.name}을(를) 추가했습니다. 먼저 ${KINDS[kind].labels.slot}을(를) 등록하세요.`, false),
  });
  return id;
}

/** 손님이 업체를 저장하거나 저장을 푼다 */
export function toggleSaved(id: string) {
  const on = snapshot.saved.includes(id);
  set({
    saved: on ? snapshot.saved.filter((x) => x !== id) : [...snapshot.saved, id],
    notice: notify(on ? "저장을 풀었습니다." : "저장했습니다. 저장 탭에서 다시 볼 수 있습니다.", false),
  });
}

/** 지금 보고 있는 업체. 업체 화면(StoreScreen)이 넣어 준다. */
export const BusinessId = createContext("");

/** 지금 보고 있는 업체의 운영 데이터와 용어 */
export function useOps(): { ops: Ops | null; business: Business | null; labels: Labels; now: number; ready: boolean } {
  const id = useContext(BusinessId);
  const { entries, now } = usePlatform();
  const entry = entries?.find((e) => e.business.id === id);
  return {
    ops: entry?.ops ?? null,
    business: entry?.business ?? null,
    labels: KINDS[entry?.business.kind ?? "other"].labels,
    now,
    ready: entries !== null,
  };
}

/** 지금 보고 있는 업체에 동작을 적용하고 결과를 알림으로 보여 준다. 성공하면 true. */
export function useDispatch(): (cmd: Command, done: string) => boolean {
  const id = useContext(BusinessId);
  return useCallback(
    (cmd, done) => {
      const entry = snapshot.entries?.find((e) => e.business.id === id);
      if (!entry) return false;
      const now = Date.now();
      const result = applyCommand(entry.ops, cmd, now);
      if (!result.ok) {
        set({ notice: notify(result.error, true) });
        return false;
      }
      set({
        entries: snapshot.entries!.map((e) => (e === entry ? { ...e, ops: result.ops } : e)),
        now,
        notice: notify(done, false),
      });
      return true;
    },
    [id],
  );
}

// 손님이 예약할 때 가게에 미리 전하는 요청: 가게가 정해 둔 칩 몇 개와 한 줄 메모.
// 예약을 마치면 브라우저에 남겨 두고, 다른 가게에서 "이전 조건 불러오기"로 다시 쓴다.

export type Asks = { chips: string[]; text: string };

export const ASK_TEXT_MAX = 50;
export const NO_ASKS: Asks = { chips: [], text: "" };

/** 가게에 전할 한 줄로 합친다. 예: "조용히 진행 · 앞머리는 그대로" */
export const askNote = (a: Asks) => [...a.chips, a.text.trim()].filter(Boolean).join(" · ");

/** 다른 가게에서 저장한 요청을 이 가게에 맞춘다. 이 가게에 없는 칩은 건너뛴다. */
export const reuseAsks = (saved: Asks, chips: string[]): Asks => ({ chips: saved.chips.filter((c) => chips.includes(c)), text: saved.text.slice(0, ASK_TEXT_MAX) });

/** 브라우저에 저장해 둔 값을 읽는다. 모양이 다르거나 비어 있으면 null */
export function parseAsks(raw: string | null): Asks | null {
  try {
    const v: unknown = JSON.parse(raw ?? "null");
    if (typeof v !== "object" || v === null) return null;
    const { chips, text } = v as Record<string, unknown>;
    if (!Array.isArray(chips) || !chips.every((c) => typeof c === "string") || typeof text !== "string") return null;
    return chips.length > 0 || text.trim() ? { chips, text } : null;
  } catch {
    return null;
  }
}

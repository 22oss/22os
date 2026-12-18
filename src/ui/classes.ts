// 누르는 요소는 모두 44px 이상 (PRD 10장)
export const primary =
  "min-h-11 rounded-xl bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-dark";
export const plain =
  "min-h-11 rounded-xl border border-line bg-surface px-4 text-sm font-semibold hover:bg-canvas";
export const danger =
  "min-h-11 rounded-xl border border-red-200 bg-red-50 px-4 text-sm font-semibold text-red-700 hover:bg-red-100";
export const field = "min-h-11 w-full rounded-xl border border-line bg-surface px-3 text-sm";
/** 길어지면 그 안에서 스크롤한다 */
export const scroll = "max-h-[26rem] overflow-y-auto overscroll-contain";
export const card = "rounded-2xl border border-line bg-surface p-4";
/** 목록이 비었을 때 보이는 카드 모양의 안내 */
export const empty = `${card} p-8 text-center text-sm text-muted`;
/** 단계·패널 안에서 지금 고를 수 없는 이유를 알리는 회색 상자 */
export const hint = "rounded-xl bg-canvas p-4 text-center text-sm text-muted";

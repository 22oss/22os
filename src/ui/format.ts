const clock = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

/** 14:05 */
export const hhmm = (t: number) => clock.format(t);

/** 오후 5시, 오후 6시 30분. 큰글씨 화면처럼 시각을 말하듯 보여 줄 때 쓴다. */
export function spokenTime(t: number): string {
  const [hour, min] = hhmm(t).split(":").map(Number);
  const h = hour % 24; // 자정을 24시로 내는 엔진이 있다
  return `${h < 12 ? "오전" : "오후"} ${h % 12 || 12}시${min ? ` ${min}분` : ""}`;
}

/** 지금 기준으로 "22분째" 또는 "10분 뒤" */
export function fromNow(now: number, t: number): string {
  const min = Math.round(Math.abs(now - t) / 60_000);
  const span = min >= 60 ? `${Math.floor(min / 60)}시간 ${min % 60}분` : `${min}분`;
  return t <= now ? `${span}째` : `${span} 뒤`;
}

const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" });

/** 한국 날짜 기준의 2026-11-29. 같은 영업일인지 비교할 때 쓴다. */
export const dayKey = (t: number) => day.format(t);

/** "방금", "4분 전", "1시간 20분 전" */
export function ago(now: number, t: number): string {
  const min = Math.floor((now - t) / 60_000);
  if (min < 1) return "방금";
  return min >= 60 ? `${Math.floor(min / 60)}시간 ${min % 60}분 전` : `${min}분 전`;
}

const md = new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", month: "long", day: "numeric" });

/** 11월 29일 */
export const monthDay = (t: number) => md.format(t);

const wd = new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", weekday: "short" });

/** 토 */
export const weekday = (t: number) => wd.format(t);

/** 13,000원. 0이면 무료 */
export const won = (price: number) => (price === 0 ? "무료" : `${price.toLocaleString("ko-KR")}원`);

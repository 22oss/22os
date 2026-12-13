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

/**
 * 받침에 맞는 조사를 붙인다. pair는 "받침 있을 때/없을 때" 순서다.
 * josa("디자이너", "과/와") → "디자이너와", josa("상담", "을/를") → "상담을", josa("A-1", "을/를") → "A-1을"
 * 한글이나 숫자로 끝나지 않으면(영문 등) 예전처럼 둘 다 적는다.
 */
export function josa(word: string, pair: string): string {
  const [hard, soft] = pair.split("/");
  const last = word.charCodeAt(word.length - 1) - 0xac00;
  // 숫자는 읽는 소리로: 영·일·삼·육·칠·팔은 받침이 있다
  const digit = /\d$/.test(word) ? "013678".includes(word.slice(-1)) : null;
  const final = digit ?? (last >= 0 && last <= 11171 ? last % 28 > 0 : null);
  return final === null ? `${word}${hard}(${soft})` : `${word}${final ? hard : soft}`;
}

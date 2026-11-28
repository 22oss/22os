const clock = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

/** 14:05 */
export const hhmm = (t: number) => clock.format(t);

/** 지금 기준으로 "22분째" 또는 "10분 뒤" */
export function fromNow(now: number, t: number): string {
  const min = Math.round(Math.abs(now - t) / 60_000);
  const span = min >= 60 ? `${Math.floor(min / 60)}시간 ${min % 60}분` : `${min}분`;
  return t <= now ? `${span}째` : `${span} 뒤`;
}

// 비상 수기 백업 (PRD 7장 5번). 인터넷이나 기기가 멈추면 매장은 종이로 운영하고, 복구 뒤 화면과 맞춰 본다.
// 그때 쓸 수 있게 오늘 방문, 자리 상태, 끝나지 않은 요청을 글 하나로 만든다. 맨 위의 기준 시각 뒤에 바뀐 것은 들어 있지 않다.
import { dayStart, type Labels } from "./business.ts";
import { isDelayed, occupant, orderText, REQUEST_LABEL, SLOT_LABEL, VISIT_LABEL, type Ops, type Request, type Visit } from "./ops.ts";

const clock = new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", hour: "2-digit", minute: "2-digit", hour12: false });
const date = new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", month: "long", day: "numeric" });

/** 전화번호의 뒤 4자리. 백업 글은 메모나 메시지로 옮겨지므로 번호 전체는 적지 않는다. */
export function phoneTail(phone?: string): string {
  const digits = (phone ?? "").replace(/\D/g, "");
  return digits.length >= 4 ? digits.slice(-4) : "";
}

/** 25분, 1시간 5분 */
function span(now: number, since: number): string {
  const min = Math.max(0, Math.floor((now - since) / 60_000));
  return min >= 60 ? `${Math.floor(min / 60)}시간 ${min % 60}분` : `${min}분`;
}

const when = (v: Visit) => v.scheduledAt ?? v.arrivedAt ?? 0;

export function backupText(name: string, labels: Labels, ops: Ops, now: number): string {
  const slotName = (id: string | null) => ops.slots.find((s) => s.id === id)?.name;
  const today = dayStart(now);
  const visits = ops.visits.filter((v) => dayStart(when(v)) === today).sort((a, b) => when(a) - when(b));
  const open = ops.requests.filter((r) => r.status === "received" || r.status === "in_progress").sort((a, b) => a.createdAt - b.createdAt);
  const out: string[] = [`[비상 백업] ${name}`, `${date.format(now)} ${clock.format(now)} 기준. 이 뒤에 바꾼 내용은 들어 있지 않습니다.`];

  out.push("", `오늘 방문 ${visits.length}건`);
  if (visits.length === 0) out.push("- 없음");
  for (const v of visits) {
    const tail = phoneTail(v.phone);
    const head = `${clock.format(when(v))} ${v.name} ${v.partySize}명${tail ? ` (전화 뒤 ${tail})` : ""}`;
    const facts = v.source === "walk_in" ? ["현장 방문", VISIT_LABEL[v.status]] : [VISIT_LABEL[v.status]];
    const seat = slotName(v.slotId);
    const want = slotName(v.wantSlotId ?? null);
    if (seat) facts.push(seat);
    else if (want) facts.push(`원하는 ${labels.slot}: ${want}`);
    if (v.caution) facts.push(`주의: ${v.caution}`);
    if (v.order?.length) facts.push(`미리 고른 ${labels.menu}: ${orderText(v.order)}`);
    if (v.note) facts.push(`전할 말: ${v.note}`);
    out.push(`- ${head}: ${facts.join(", ")}`);
  }

  out.push("", `${labels.slot} 상태 (이용 중 ${ops.slots.filter((s) => s.status === "occupied").length}/${ops.slots.length})`);
  for (const s of ops.slots) {
    const facts: string[] = [SLOT_LABEL[s.status]];
    const who = s.status === "occupied" || s.status === "held" ? occupant(ops, s.id) : null;
    if (who) facts.push(`${who.name} ${who.partySize}명`);
    if (s.status === "held" && who?.scheduledAt) facts.push(`${clock.format(who.scheduledAt)} 예약`);
    if ((s.status === "occupied" || s.status === "cleaning") && s.since) facts.push(`${span(now, s.since)}째`);
    if (s.status === "blocked" && s.blockedReason) facts.push(`사유: ${s.blockedReason}`);
    out.push(`- ${s.name}: ${facts.join(", ")}`);
  }

  const line = (r: Request) => {
    const facts = [REQUEST_LABEL[r.status], `${r.status === "in_progress" ? "시작한 지" : "접수한 지"} ${span(now, r.status === "in_progress" ? (r.startedAt ?? r.createdAt) : r.createdAt)}`];
    if (isDelayed(r, now)) facts.push("지연");
    if (r.check) facts.push(`필수 확인: ${r.check.text} (${r.check.checkedAt ? "확인함" : "아직 확인 안 함"})`);
    return `- ${slotName(r.slotId) ?? `${labels.slot} 없음`} ${r.text}: ${facts.join(", ")}`;
  };
  const active = open.filter((r) => !r.deferred);
  const later = open.filter((r) => r.deferred);
  out.push("", `끝나지 않은 ${labels.request} ${active.length}건`);
  out.push(...(active.length ? active.map(line) : ["- 없음"]));
  if (later.length) out.push("", `나중에 처리할 ${labels.request} ${later.length}건`, ...later.map(line));

  return out.join("\n");
}

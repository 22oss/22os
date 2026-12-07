// 방문·자리·요청을 함께 바꾸는 운영 동작. 화면과 (나중의) 서버 API가 같은 규칙을 쓰도록
// 시간과 ID를 밖에서 받는 순수 함수로 둔다.
import {
  nextRequestStatus,
  nextSlotStatus,
  nextVisitStatus,
  type RequestStatus,
  type SlotAction,
  type SlotStatus,
  type VisitAction,
  type VisitStatus,
} from "./transitions.ts";
import { dayStart } from "./business.ts";

export type Visit = {
  id: string;
  source: "reservation" | "walk_in";
  name: string;
  partySize: number;
  phone?: string;
  note?: string;
  /** 주의사항(알레르기 등). 있으면 이 방문의 요청에 필수 확인이 걸린다. */
  caution?: string;
  scheduledAt?: number;
  status: VisitStatus;
  slotId: string | null;
  /** 손님이 예약하면서 고른 자리. 도착 전에는 자리를 홀드하지 않고 이 값만 기억해 둔다. */
  wantSlotId?: string;
  /** wantSlotId가 손님이 고른 것이 아니라, "상관없음"으로 예약할 때 맡을 수 있는 사람으로 정해 둔 것이다 */
  wantAuto?: boolean;
  /** 손님이 예약하면서 미리 고른 메뉴. 메뉴가 바뀌어도 남도록 이름을 그대로 적어 둔다. */
  order?: OrderLine[];
  /** 손님이 예약하면서 고른 기분. 가게가 응대에 참고한다. */
  mood?: string;
  /** 손님이 예약하면서 동의한 가게의 약속. 가게가 문구를 바꿔도 남도록 그대로 적어 둔다. */
  agreed?: string[];
  arrivedAt?: number;
  seatedAt?: number;
  leftAt?: number;
};

/** price는 예약 당시의 가격(원). 결제 금액이 아니라 결산에서 예상 금액을 보여 주는 데 쓴다. */
export type OrderLine = { name: string; qty: number; price?: number };

/** 닭갈비 2, 볶음밥 1 */
export const orderText = (order: OrderLine[]) => order.map((line) => `${line.name} ${line.qty}`).join(", ");

export type Slot = {
  id: string;
  name: string;
  capacity: number;
  status: SlotStatus;
  /** 지금 상태가 된 시각 */
  since?: number;
  blockedReason?: string;
  /** 손님에게 보이는 짧은 설명. 사람을 고르는 업종에서는 전문 분야를 적는다. */
  note?: string;
  /** 손님의 앱 예약에서 숨긴 자리. 손님 화면에 나오지 않고 앱 예약이 쓰지 못한다. 현장에서는 그대로 쓴다. */
  hidden?: boolean;
  /**
   * 배치도에서의 위치와 크기 (Floor 좌표계).
   * desk를 주면 테이블이 아니라 모니터가 놓인 좌석으로 그린다(PC방 등). 값은 모니터가 놓이는 쪽이고, 의자는 반대쪽에 그린다.
   */
  layout: { x: number; y: number; w: number; h: number; desk?: "top" | "bottom" };
};

export type Request = {
  id: string;
  visitId: string | null;
  slotId: string | null;
  text: string;
  status: RequestStatus;
  deferred: boolean;
  /** 필수 확인. checkedAt이 없으면 완료할 수 없다. */
  check: { text: string; checkedAt?: number } | null;
  createdAt: number;
  startedAt?: number;
  doneAt?: number;
};

export type Fixture = {
  /** 그리는 모양. box는 계산대 같은 고정물, zone은 주방처럼 손님이 쓰지 않는 구역 */
  kind: "window" | "entrance" | "box" | "zone";
  label: string;
  x: number;
  y: number;
  w: number;
  h: number;
};

export type Ops = {
  visits: Visit[];
  slots: Slot[];
  requests: Request[];
  floor: { w: number; h: number; fixtures: Fixture[] };
  /** 이 날(한국 시간 0시)의 앱 예약을 막아 두었다. 붐빌 때 쓰고, 날이 바뀌면 저절로 풀린다. */
  bookingClosedDay?: number;
  /** 이 시각 전까지의 앱 예약을 막아 두었다. 자리가 꽉 찼을 때 한 시간씩 막고, 시각이 지나면 저절로 풀린다. */
  bookingPausedUntil?: number;
};

export type Command =
  | {
      type: "add_visit";
      id: string;
      source: "reservation" | "walk_in";
      name: string;
      partySize: number;
      scheduledAt?: number;
      phone?: string;
      note?: string;
      caution?: string;
      wantSlotId?: string;
      wantAuto?: boolean;
      order?: OrderLine[];
      mood?: string;
      agreed?: string[];
    }
  | { type: "hide_slot" | "show_slot"; slotId: string }
  | {
      type: "mark_late" | "confirm_arrival" | "mark_no_show" | "cancel_visit";
      visitId: string;
    }
  | { type: "assign_slot"; visitId: string; slotId: string }
  | {
      type: "seat_walk_in";
      slotId: string;
      visitId: string;
      partySize?: number;
      name?: string;
    }
  | {
      type: "release_hold" | "end_use" | "finish_cleaning" | "unblock_slot";
      slotId: string;
    }
  | { type: "block_slot"; slotId: string; reason: string }
  | { type: "add_slot"; id: string; name: string; capacity: number; note?: string }
  | {
      type: "add_request";
      id: string;
      slotId: string | null;
      text: string;
      check?: string;
      deferred?: boolean;
    }
  | {
      type:
        | "start_request"
        | "complete_request"
        | "cancel_request"
        | "check_request";
      requestId: string;
    }
  | { type: "set_deferred"; requestId: string; deferred: boolean }
  | { type: "close_booking" | "open_booking" | "pause_booking" | "resume_booking" };

export type Result = { ok: true; ops: Ops } | { ok: false; error: string };

export const VISIT_LABEL: Record<VisitStatus, string> = {
  expected: "방문 예정",
  late: "지각·조율",
  arrived: "도착",
  seated: "이용 중",
  left: "퇴장",
  no_show: "노쇼",
  canceled: "취소",
};
export const SLOT_LABEL: Record<SlotStatus, string> = {
  available: "이용 가능",
  held: "예약 홀드",
  occupied: "이용 중",
  cleaning: "정리·점검 중",
  blocked: "이용 불가",
};
export const REQUEST_LABEL: Record<RequestStatus, string> = {
  received: "접수",
  in_progress: "진행 중",
  done: "완료",
  canceled: "취소",
};

/** 그 자리를 쓰고 있거나 홀드한 방문 */
export function occupant(ops: Ops, slotId: string): Visit | null {
  return (
    ops.visits.find(
      (v) =>
        v.slotId === slotId &&
        (v.status === "seated" || v.status === "expected" || v.status === "late"),
    ) ?? null
  );
}

/** 그 자리의 아직 끝나지 않은 요청 */
export function openRequests(ops: Ops, slotId: string): Request[] {
  return ops.requests.filter(
    (r) =>
      r.slotId === slotId &&
      (r.status === "received" || r.status === "in_progress"),
  );
}

/** 지연 기준(분). 설정 화면이 생기면 매장 설정에서 읽는다. */
export const DELAY_MIN = { start: 5, finish: 15 };

/** 접수 후 너무 오래 시작하지 않았거나, 시작 후 너무 오래 끝나지 않은 요청. 보류한 요청은 지연으로 보지 않는다. */
export function isDelayed(r: Request, now: number): boolean {
  if (r.deferred) return false;
  if (r.status === "received") return now - r.createdAt > DELAY_MIN.start * 60_000;
  if (r.status === "in_progress") return now - (r.startedAt ?? r.createdAt) > DELAY_MIN.finish * 60_000;
  return false;
}

/** 큰글씨 화면의 "긴급 자리 잠금"을 한 번 누르면 앱 예약을 막는 시간(분) */
export const PAUSE_MIN = 60;

/** 그 시각이 속한 날의 앱 예약을 통째로 막아 두었는가 */
export const dayClosed = (ops: Ops, at: number) => ops.bookingClosedDay !== undefined && dayStart(at) === ops.bookingClosedDay;

/** 한 시간 막기가 걸려 있으면 풀리는 시각, 아니면 null */
export const pausedUntil = (ops: Ops, now: number) => (ops.bookingPausedUntil !== undefined && now < ops.bookingPausedUntil ? ops.bookingPausedUntil : null);

/** 그 시각의 앱 예약을 가게가 막아 두었는가: 그날을 통째로 막았거나, 한 시간 막기가 끝나기 전의 시각이다 */
export const bookingClosed = (ops: Ops, at: number) => dayClosed(ops, at) || (ops.bookingPausedUntil !== undefined && at < ops.bookingPausedUntil);

/** 오늘 아직 오지 않은 예약(방문 예정, 지각). 시각 순. */
export function upcomingToday(ops: Ops, now: number): Visit[] {
  const today = dayStart(now);
  return ops.visits
    .filter((v) => (v.status === "expected" || v.status === "late") && v.scheduledAt !== undefined && dayStart(v.scheduledAt) === today)
    .sort((a, b) => a.scheduledAt! - b.scheduledAt!);
}

/** 손님이 자리를 차지하기 시작하는 시각. 끝난 방문은 자리를 차지하지 않는다. */
function holdsFrom(v: Visit): number | undefined {
  if (v.status === "seated") return v.seatedAt;
  if (v.status === "arrived") return v.arrivedAt;
  if (v.status === "expected" || v.status === "late") return v.scheduledAt;
  return undefined;
}

/**
 * 그 시각의 자리 사정 (자리 수 기준 시간대 예약).
 * 예약 한 건(또는 지금 이용 중인 손님)은 turnMin 동안 자리 하나를 차지한다.
 * free는 아무도 정해 두지 않은 자리, waiting은 자리를 정하지 않은 채 겹치는 예약들의 인원(많은 순)이다.
 */
function layoutAt(ops: Ops, at: number, turnMin: number, now: number) {
  const turn = turnMin * 60_000;
  // 숨긴 자리는 앱 예약이 쓰지 못한다. 지금 이용 불가인 자리는 같은 날의 예약에서만 뺀다
  const usable = ops.slots.filter((s) => !s.hidden && !(s.status === "blocked" && dayStart(at) === dayStart(now)));
  const holding = ops.visits.filter((v) => {
    const from = holdsFrom(v);
    return from !== undefined && from < at + turn && at < from + turn;
  });
  // 배정됐거나 손님이 고른 자리가 있으면 그 자리를 차지한 것으로 본다
  const seatOf = (v: Visit) => v.slotId ?? v.wantSlotId;
  const free = usable.filter((s) => !holding.some((v) => seatOf(v) === s.id));
  // 가게가 숨긴 자리에 앉힌 손님은 앱 예약이 쓰는 자리를 차지하지 않는다
  const tucked = (v: Visit) => ops.slots.some((s) => s.hidden && s.id === seatOf(v));
  const waiting = holding
    .filter((v) => !usable.some((s) => s.id === seatOf(v)) && !tucked(v))
    .map((v) => v.partySize)
    .sort((a, b) => b - a);
  return { free, waiting };
}

/** 자리를 정하지 않은 예약을 들어갈 수 있는 가장 작은 자리에 채운다. 맞는 자리가 없으면 가장 큰 자리를 쓴 것으로 본다. */
function fill(capacities: number[], waiting: number[]) {
  const left = [...capacities].sort((a, b) => a - b);
  let unplaced = 0;
  for (const size of waiting) {
    const i = left.findIndex((capacity) => capacity >= size);
    if (i === -1) {
      unplaced++;
      left.pop();
    } else left.splice(i, 1);
  }
  return { left, unplaced };
}

const capacityOf = (s: Slot) => s.capacity;

/** 그 시각에 그 인원이 앉을 수 있는 남은 자리 수 */
export function openSlots(ops: Ops, at: number, partySize: number, turnMin: number, now: number): number {
  if (bookingClosed(ops, at)) return 0;
  const { free, waiting } = layoutAt(ops, at, turnMin, now);
  return fill(free.map(capacityOf), waiting).left.filter((capacity) => capacity >= partySize).length;
}

/** 그 시각에 그 인원이 직접 고를 수 있는 자리. 그 자리를 내줘도 이미 받은 예약들이 앉을 자리가 모자라지 않아야 한다. */
export function openSlotIds(ops: Ops, at: number, partySize: number, turnMin: number, now: number): string[] {
  if (bookingClosed(ops, at)) return [];
  const { free, waiting } = layoutAt(ops, at, turnMin, now);
  const base = fill(free.map(capacityOf), waiting);
  return free
    .filter((s) => {
      if (s.capacity < partySize) return false;
      const without = fill(free.filter((x) => x !== s).map(capacityOf), waiting);
      return without.unplaced === base.unplaced && without.left.length === base.left.length - 1;
    })
    .map((s) => s.id);
}

export function applyCommand(ops: Ops, cmd: Command, now: number): Result {
  const draft = structuredClone(ops);
  const error = run(draft, cmd, now);
  return error ? { ok: false, error } : { ok: true, ops: draft };
}

function stepVisit(v: Visit, action: VisitAction, slotHeld = false) {
  const to = nextVisitStatus(v.status, action, slotHeld);
  if (!to) return `${VISIT_LABEL[v.status]} 상태에서는 할 수 없는 동작입니다.`;
  v.status = to;
  return null;
}

/** 미리 고른 메뉴가 있으면, 자리에 앉는 순간 그 자리의 요청으로 올린다. 손님이 전한 말과 주의사항이 함께 간다. */
function raiseOrder(d: Ops, v: Visit, now: number) {
  if (!v.order?.length) return;
  d.requests.push({
    id: `order-${v.id}`,
    visitId: v.id,
    slotId: v.slotId,
    text: orderText(v.order) + (v.note ? ` (${v.note})` : ""),
    status: "received",
    deferred: false,
    check: v.caution ? { text: v.caution } : null,
    createdAt: now,
  });
}

function stepSlot(s: Slot, action: SlotAction, now: number) {
  const to = nextSlotStatus(s.status, action);
  if (!to) return `${s.name}: ${SLOT_LABEL[s.status]} 상태에서는 할 수 없는 동작입니다.`;
  s.status = to;
  s.since = now;
  delete s.blockedReason;
  return null;
}

// 초안(d)을 직접 고친다. 오류 문자열을 돌려주면 초안은 버려진다.
function run(d: Ops, cmd: Command, now: number): string | null {
  const visit = (id: string) => d.visits.find((v) => v.id === id);
  const slot = (id: string) => d.slots.find((s) => s.id === id);
  const request = (id: string) => d.requests.find((r) => r.id === id);

  switch (cmd.type) {
    case "add_visit": {
      if (!Number.isInteger(cmd.partySize) || cmd.partySize < 1)
        return "인원은 1명 이상이어야 합니다.";
      const walkIn = cmd.source === "walk_in";
      if (!walkIn && cmd.scheduledAt == null) return "예약 시간을 입력하세요.";
      if (!walkIn && !cmd.name.trim()) return "예약자 이름을 입력하세요.";
      if (cmd.wantSlotId && !slot(cmd.wantSlotId)) return "자리를 찾을 수 없습니다.";
      if (cmd.order?.some((line) => !line.name.trim() || !Number.isInteger(line.qty) || line.qty < 1 || line.qty > 99 || (line.price ?? 0) < 0))
        return "고른 메뉴의 수량을 확인해 주세요.";
      d.visits.push({
        id: cmd.id,
        source: cmd.source,
        name: cmd.name.trim() || "현장 손님",
        partySize: cmd.partySize,
        phone: cmd.phone?.trim() || undefined,
        note: cmd.note?.trim() || undefined,
        caution: cmd.caution?.trim() || undefined,
        scheduledAt: cmd.scheduledAt,
        status: walkIn ? "arrived" : "expected",
        slotId: null,
        wantSlotId: cmd.wantSlotId,
        wantAuto: cmd.wantSlotId && cmd.wantAuto ? true : undefined,
        order: cmd.order?.length ? cmd.order : undefined,
        mood: cmd.mood?.trim().slice(0, 20) || undefined,
        agreed: cmd.agreed?.length ? cmd.agreed : undefined,
        arrivedAt: walkIn ? now : undefined,
      });
      return null;
    }

    case "mark_late": {
      const v = visit(cmd.visitId);
      return v ? stepVisit(v, "mark_late") : "방문을 찾을 수 없습니다.";
    }

    case "confirm_arrival": {
      const v = visit(cmd.visitId);
      if (!v) return "방문을 찾을 수 없습니다.";
      const held = v.slotId ? slot(v.slotId) : undefined;
      const error = stepVisit(v, "confirm_arrival", Boolean(held));
      if (error) return error;
      v.arrivedAt = now;
      if (!held) return null;
      v.seatedAt = now;
      raiseOrder(d, v, now);
      return stepSlot(held, "occupy", now);
    }

    case "mark_no_show":
    case "cancel_visit": {
      const v = visit(cmd.visitId);
      if (!v) return "방문을 찾을 수 없습니다.";
      const error = stepVisit(
        v,
        cmd.type === "mark_no_show" ? "mark_no_show" : "cancel",
      );
      if (error) return error;
      const held = v.slotId ? slot(v.slotId) : undefined;
      v.slotId = null;
      return held ? stepSlot(held, "release_hold", now) : null;
    }

    case "assign_slot": {
      const v = visit(cmd.visitId);
      const s = slot(cmd.slotId);
      if (!v || !s) return "방문 또는 자리를 찾을 수 없습니다.";
      if (s.status !== "available")
        return `${s.name}: ${SLOT_LABEL[s.status]} 상태라 배정할 수 없습니다.`;
      if (v.status === "expected" || v.status === "late") {
        // 도착 전 배정은 홀드. 이미 홀드한 자리가 있으면 그 자리는 풀어 준다.
        const previous = v.slotId ? slot(v.slotId) : undefined;
        if (previous) stepSlot(previous, "release_hold", now);
        v.slotId = s.id;
        return stepSlot(s, "hold", now);
      }
      const error = stepVisit(v, "seat");
      if (error) return error;
      v.slotId = s.id;
      v.seatedAt = now;
      raiseOrder(d, v, now);
      return stepSlot(s, "occupy", now);
    }

    case "seat_walk_in": {
      const s = slot(cmd.slotId);
      if (!s) return "자리를 찾을 수 없습니다.";
      if (s.status !== "available")
        return `${s.name}: ${SLOT_LABEL[s.status]} 상태라 바로 착석할 수 없습니다.`;
      d.visits.push({
        id: cmd.visitId,
        source: "walk_in",
        name: cmd.name?.trim() || "현장 손님",
        partySize: cmd.partySize ?? 1,
        status: "seated",
        slotId: s.id,
        arrivedAt: now,
        seatedAt: now,
      });
      return stepSlot(s, "occupy", now);
    }

    case "release_hold": {
      const s = slot(cmd.slotId);
      if (!s) return "자리를 찾을 수 없습니다.";
      const holder = occupant(d, s.id);
      const error = stepSlot(s, "release_hold", now);
      if (!error && holder) holder.slotId = null;
      return error;
    }

    case "end_use": {
      const s = slot(cmd.slotId);
      if (!s) return "자리를 찾을 수 없습니다.";
      const guest = occupant(d, s.id);
      const error = stepSlot(s, "end_use", now);
      if (error || !guest) return error;
      guest.leftAt = now;
      return stepVisit(guest, "leave");
    }

    case "finish_cleaning":
    case "unblock_slot": {
      const s = slot(cmd.slotId);
      return s ? stepSlot(s, cmd.type === "unblock_slot" ? "unblock" : cmd.type, now) : "자리를 찾을 수 없습니다.";
    }

    case "block_slot": {
      const s = slot(cmd.slotId);
      if (!s) return "자리를 찾을 수 없습니다.";
      if (!cmd.reason.trim()) return "이용 불가 사유를 입력하세요.";
      const error = stepSlot(s, "block", now);
      if (!error) s.blockedReason = cmd.reason.trim();
      return error;
    }

    case "hide_slot":
    case "show_slot": {
      const s = slot(cmd.slotId);
      if (!s) return "자리를 찾을 수 없습니다.";
      if (cmd.type === "hide_slot") s.hidden = true;
      else delete s.hidden;
      return null;
    }

    case "add_slot": {
      const name = cmd.name.trim();
      if (!name) return "이름을 입력하세요.";
      if (d.slots.some((s) => s.name === name)) return `${name}: 같은 이름이 이미 있습니다.`;
      if (!Number.isInteger(cmd.capacity) || cmd.capacity < 1) return "수용 인원은 1명 이상이어야 합니다.";
      // 배치도 편집 화면이 생기기 전까지는 왼쪽 위부터 한 줄에 네 개씩, 이미 있는 자리나 고정물과
      // 겹치지 않는 첫 칸에 놓는다. 의자를 그릴 자리만큼 여유(30)를 둔다.
      const taken = [...d.slots.map((s) => s.layout), ...d.floor.fixtures];
      const cell = (i: number) => ({ x: 60 + (i % 4) * 340, y: 80 + Math.floor(i / 4) * 230, w: 260, h: 150 });
      const free = (c: Slot["layout"]) =>
        !taken.some((t) => c.x - 30 < t.x + t.w && t.x < c.x + c.w + 30 && c.y - 30 < t.y + t.h && t.y < c.y + c.h + 30);
      let i = 0;
      while (!free(cell(i))) i++;
      const layout = cell(i);
      d.floor.h = Math.max(d.floor.h, layout.y + layout.h + 80);
      d.slots.push({ id: cmd.id, name, capacity: cmd.capacity, status: "available", note: cmd.note?.trim() || undefined, layout });
      return null;
    }

    case "add_request": {
      if (!cmd.text.trim()) return "요청 내용을 입력하세요.";
      if (cmd.slotId && !slot(cmd.slotId)) return "자리를 찾을 수 없습니다.";
      const guest = cmd.slotId ? occupant(d, cmd.slotId) : null;
      // 주의사항이 있는 방문의 요청은 필수 확인이 기본으로 걸린다 (PRD 7장 3번)
      const check = cmd.check?.trim() || guest?.caution;
      d.requests.push({
        id: cmd.id,
        visitId: guest?.id ?? null,
        slotId: cmd.slotId,
        text: cmd.text.trim(),
        status: "received",
        deferred: cmd.deferred ?? false,
        check: check ? { text: check } : null,
        createdAt: now,
      });
      return null;
    }

    case "start_request":
    case "complete_request":
    case "cancel_request": {
      const r = request(cmd.requestId);
      if (!r) return "요청을 찾을 수 없습니다.";
      const action = cmd.type === "start_request" ? "start" : cmd.type === "complete_request" ? "complete" : "cancel";
      const locked = Boolean(r.check) && !r.check?.checkedAt;
      const to = nextRequestStatus(r.status, action, {
        required: Boolean(r.check),
        checked: !locked,
      });
      if (!to)
        return action === "complete" && locked
          ? "필수 확인을 먼저 체크해야 완료할 수 있습니다."
          : `${REQUEST_LABEL[r.status]} 상태에서는 할 수 없는 동작입니다.`;
      r.status = to;
      if (to === "in_progress") r.startedAt = now;
      if (to === "done") {
        r.doneAt = now;
        r.deferred = false;
      }
      return null;
    }

    case "check_request": {
      const r = request(cmd.requestId);
      if (!r?.check) return "필수 확인이 걸린 요청이 아닙니다.";
      r.check.checkedAt = now;
      return null;
    }

    case "close_booking": {
      if (dayClosed(d, now)) return "오늘 예약은 이미 막아 두었습니다.";
      d.bookingClosedDay = dayStart(now);
      return null;
    }

    // 다시 열면 오늘 막기와 한 시간 막기를 함께 푼다
    case "open_booking": {
      if (!bookingClosed(d, now)) return "오늘 예약은 열려 있습니다.";
      delete d.bookingClosedDay;
      delete d.bookingPausedUntil;
      return null;
    }

    // 이미 막아 둔 동안 다시 누르면 지금부터 한 시간으로 늘린다
    case "pause_booking": {
      if (dayClosed(d, now)) return "오늘 예약은 이미 막아 두었습니다.";
      d.bookingPausedUntil = now + PAUSE_MIN * 60_000;
      return null;
    }

    case "resume_booking": {
      if (pausedUntil(d, now) === null) return "앱 예약은 열려 있습니다.";
      delete d.bookingPausedUntil;
      return null;
    }

    case "set_deferred": {
      const r = request(cmd.requestId);
      if (!r) return "요청을 찾을 수 없습니다.";
      if (r.status !== "received" && r.status !== "in_progress")
        return "끝난 요청은 보류할 수 없습니다.";
      r.deferred = cmd.deferred;
      return null;
    }
  }
}

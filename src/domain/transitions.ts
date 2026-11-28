// PRD 6장의 상태 전이 표를 그대로 옮긴 것. 표에 없는 전이는 모두 null(거부)이다.

export type VisitStatus =
  | "expected" // 방문 예정
  | "late" // 지각·조율
  | "arrived" // 도착 (자리 미배정)
  | "seated" // 이용 중
  | "left" // 퇴장
  | "no_show" // 노쇼
  | "canceled"; // 취소
export type VisitAction =
  | "mark_late"
  | "confirm_arrival"
  | "mark_no_show"
  | "cancel"
  | "seat"
  | "leave";

export type SlotStatus =
  | "available" // 이용 가능
  | "held" // 예약 홀드
  | "occupied" // 이용 중
  | "cleaning" // 정리·점검 중
  | "blocked"; // 이용 불가
export type SlotAction =
  | "hold"
  | "release_hold"
  | "occupy"
  | "end_use"
  | "finish_cleaning"
  | "block"
  | "unblock";

export type RequestStatus =
  | "received" // 접수
  | "in_progress" // 진행 중
  | "done" // 완료
  | "canceled"; // 취소
export type RequestAction = "start" | "complete" | "cancel";

type Table<S extends string, A extends string> = Record<
  S,
  Partial<Record<A, S>>
>;

const VISIT: Table<VisitStatus, VisitAction> = {
  expected: {
    mark_late: "late",
    confirm_arrival: "arrived",
    mark_no_show: "no_show",
    cancel: "canceled",
  },
  late: {
    confirm_arrival: "arrived",
    mark_no_show: "no_show",
    cancel: "canceled",
  },
  no_show: { confirm_arrival: "arrived" },
  arrived: { seat: "seated", cancel: "canceled" },
  seated: { leave: "left" },
  left: {},
  canceled: {},
};

const SLOT: Table<SlotStatus, SlotAction> = {
  available: { hold: "held", occupy: "occupied", block: "blocked" },
  held: { occupy: "occupied", release_hold: "available" },
  occupied: { end_use: "cleaning" },
  cleaning: { finish_cleaning: "available", block: "blocked" },
  blocked: { unblock: "available" },
};

const REQUEST: Table<RequestStatus, RequestAction> = {
  received: { start: "in_progress", complete: "done", cancel: "canceled" },
  in_progress: { complete: "done", cancel: "canceled" },
  done: {},
  canceled: {},
};

/** 자리가 이미 홀드된 방문은 방문 확인과 동시에 이용 중이 된다. */
export function nextVisitStatus(
  from: VisitStatus,
  action: VisitAction,
  slotHeld = false,
): VisitStatus | null {
  const to = VISIT[from][action] ?? null;
  return to === "arrived" && slotHeld ? "seated" : to;
}

export function nextSlotStatus(
  from: SlotStatus,
  action: SlotAction,
): SlotStatus | null {
  return SLOT[from][action] ?? null;
}

/** 필수 확인이 걸린 요청은 확인 체크 전에는 완료할 수 없다. */
export function nextRequestStatus(
  from: RequestStatus,
  action: RequestAction,
  check: { required: boolean; checked: boolean } = {
    required: false,
    checked: false,
  },
): RequestStatus | null {
  if (action === "complete" && check.required && !check.checked) return null;
  return REQUEST[from][action] ?? null;
}

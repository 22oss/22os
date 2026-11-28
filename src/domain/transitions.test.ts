import assert from "node:assert/strict";
import { test } from "node:test";
import {
  nextRequestStatus,
  nextSlotStatus,
  nextVisitStatus,
  type RequestAction,
  type RequestStatus,
  type SlotAction,
  type SlotStatus,
  type VisitAction,
  type VisitStatus,
} from "./transitions.ts";

// 허용되는 전이를 PRD 6장의 표에서 직접 옮겨 적었다(구현의 표를 재사용하지 않는다).
// 여기에 없는 (상태, 동작) 조합은 전부 거부되어야 한다.
function checkAll<S extends string, A extends string>(
  statuses: readonly S[],
  actions: readonly A[],
  allowed: readonly (readonly [S, A, S])[],
  next: (from: S, action: A) => S | null,
) {
  for (const from of statuses) {
    for (const action of actions) {
      const rule = allowed.find((r) => r[0] === from && r[1] === action);
      assert.equal(
        next(from, action),
        rule ? rule[2] : null,
        `${from} --${action}-->`,
      );
    }
  }
}

test("방문: 표에 있는 전이만 허용한다", () => {
  const statuses: VisitStatus[] = [
    "expected",
    "late",
    "arrived",
    "seated",
    "left",
    "no_show",
    "canceled",
  ];
  const actions: VisitAction[] = [
    "mark_late",
    "confirm_arrival",
    "mark_no_show",
    "cancel",
    "seat",
    "leave",
  ];
  checkAll(
    statuses,
    actions,
    [
      ["expected", "mark_late", "late"],
      ["expected", "confirm_arrival", "arrived"],
      ["late", "confirm_arrival", "arrived"],
      ["expected", "mark_no_show", "no_show"],
      ["late", "mark_no_show", "no_show"],
      ["expected", "cancel", "canceled"],
      ["late", "cancel", "canceled"],
      ["no_show", "confirm_arrival", "arrived"],
      ["arrived", "seat", "seated"],
      ["arrived", "cancel", "canceled"],
      ["seated", "leave", "left"],
    ],
    (from, action) => nextVisitStatus(from, action),
  );
});

test("방문: 자리가 홀드되어 있으면 방문 확인과 동시에 이용 중이 된다", () => {
  assert.equal(nextVisitStatus("expected", "confirm_arrival", true), "seated");
  assert.equal(nextVisitStatus("late", "confirm_arrival", true), "seated");
  // 홀드 여부는 방문 확인 외의 동작에 영향을 주지 않는다
  assert.equal(nextVisitStatus("expected", "mark_late", true), "late");
  assert.equal(nextVisitStatus("seated", "confirm_arrival", true), null);
});

test("자리: 표에 있는 전이만 허용한다", () => {
  const statuses: SlotStatus[] = [
    "available",
    "held",
    "occupied",
    "cleaning",
    "blocked",
  ];
  const actions: SlotAction[] = [
    "hold",
    "release_hold",
    "occupy",
    "end_use",
    "finish_cleaning",
    "block",
    "unblock",
  ];
  checkAll(
    statuses,
    actions,
    [
      ["available", "hold", "held"],
      ["available", "occupy", "occupied"],
      ["held", "occupy", "occupied"],
      ["held", "release_hold", "available"],
      ["occupied", "end_use", "cleaning"],
      ["cleaning", "finish_cleaning", "available"],
      ["available", "block", "blocked"],
      ["cleaning", "block", "blocked"],
      ["blocked", "unblock", "available"],
    ],
    nextSlotStatus,
  );
});

test("요청: 표에 있는 전이만 허용한다", () => {
  const statuses: RequestStatus[] = [
    "received",
    "in_progress",
    "done",
    "canceled",
  ];
  const actions: RequestAction[] = ["start", "complete", "cancel"];
  checkAll(
    statuses,
    actions,
    [
      ["received", "start", "in_progress"],
      ["received", "complete", "done"],
      ["in_progress", "complete", "done"],
      ["received", "cancel", "canceled"],
      ["in_progress", "cancel", "canceled"],
    ],
    (from, action) => nextRequestStatus(from, action),
  );
});

test("요청: 필수 확인을 체크하기 전에는 완료할 수 없다", () => {
  const unchecked = { required: true, checked: false };
  const checked = { required: true, checked: true };
  assert.equal(nextRequestStatus("received", "complete", unchecked), null);
  assert.equal(nextRequestStatus("in_progress", "complete", unchecked), null);
  assert.equal(nextRequestStatus("in_progress", "complete", checked), "done");
  // 잠금은 완료만 막는다. 진행 시작과 취소는 그대로 된다.
  assert.equal(nextRequestStatus("received", "start", unchecked), "in_progress");
  assert.equal(nextRequestStatus("received", "cancel", unchecked), "canceled");
});

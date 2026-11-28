import assert from "node:assert/strict";
import { test } from "node:test";
import { applyCommand, DELAY_MIN, isDelayed, occupant, openRequests, type Command, type Ops } from "./ops.ts";
import { emptyOps, sampleOps, samplePlatform } from "./sample.ts";

const NOW = 1_000_000_000_000;
const slotOf = (ops: Ops, id: string) => ops.slots.find((s) => s.id === id)!;
const visitOf = (ops: Ops, id: string) => ops.visits.find((v) => v.id === id)!;
const requestOf = (ops: Ops, id: string) => ops.requests.find((r) => r.id === id)!;

function ok(ops: Ops, cmd: Command, now = NOW): Ops {
  const r = applyCommand(ops, cmd, now);
  assert.ok(r.ok, r.ok ? "" : r.error);
  return r.ops;
}
function rejected(ops: Ops, cmd: Command): string {
  const r = applyCommand(ops, cmd, NOW);
  assert.equal(r.ok, false, `${cmd.type} 이(가) 거부되어야 한다`);
  return r.ok ? "" : r.error;
}

test("홀드된 예약 손님은 방문 확인과 동시에 그 자리에서 이용을 시작한다", () => {
  const ops = ok(sampleOps(NOW), { type: "confirm_arrival", visitId: "v2" });
  assert.equal(visitOf(ops, "v2").status, "seated");
  assert.equal(slotOf(ops, "s4").status, "occupied");
  assert.equal(visitOf(ops, "v2").seatedAt, NOW);
});

test("도착 전 배정은 홀드, 도착 후 배정은 이용 시작이다", () => {
  let ops = ok(sampleOps(NOW), { type: "assign_slot", visitId: "v4", slotId: "s2" });
  assert.equal(slotOf(ops, "s2").status, "held");
  assert.equal(visitOf(ops, "v4").status, "expected");

  ops = ok(ops, { type: "confirm_arrival", visitId: "v3" });
  assert.equal(visitOf(ops, "v3").status, "arrived");
  ops = ok(ops, { type: "assign_slot", visitId: "v3", slotId: "s5" });
  assert.equal(visitOf(ops, "v3").status, "seated");
  assert.equal(slotOf(ops, "s5").status, "occupied");
});

test("홀드를 다른 자리로 옮기면 먼저 잡은 자리는 풀린다", () => {
  const ops = ok(sampleOps(NOW), { type: "assign_slot", visitId: "v2", slotId: "s5" });
  assert.equal(slotOf(ops, "s4").status, "available");
  assert.equal(slotOf(ops, "s5").status, "held");
  assert.equal(visitOf(ops, "v2").slotId, "s5");
});

test("쓸 수 없는 자리에는 배정되지 않는다", () => {
  const ops = ok(sampleOps(NOW), { type: "confirm_arrival", visitId: "v3" });
  for (const slotId of ["s1", "s3", "s4", "s6"]) {
    rejected(ops, { type: "assign_slot", visitId: "v3", slotId });
    rejected(ops, { type: "seat_walk_in", visitId: "w1", slotId });
  }
});

test("노쇼·취소하면 홀드한 자리가 풀린다", () => {
  for (const type of ["mark_no_show", "cancel_visit"] as const) {
    const ops = ok(sampleOps(NOW), { type, visitId: "v2" });
    assert.equal(slotOf(ops, "s4").status, "available");
    assert.equal(visitOf(ops, "v2").slotId, null);
  }
});

test("이용 종료는 자리를 정리 중으로, 손님을 퇴장으로 바꾼다", () => {
  let ops = ok(sampleOps(NOW), { type: "end_use", slotId: "s1" });
  assert.equal(slotOf(ops, "s1").status, "cleaning");
  assert.equal(visitOf(ops, "v1").status, "left");
  assert.equal(occupant(ops, "s1"), null);
  ops = ok(ops, { type: "finish_cleaning", slotId: "s1" });
  assert.equal(slotOf(ops, "s1").status, "available");
});

test("현장 손님 바로 착석은 방문을 만들고 자리를 이용 중으로 바꾼다", () => {
  const ops = ok(sampleOps(NOW), { type: "seat_walk_in", visitId: "w1", slotId: "s2", partySize: 2 });
  assert.equal(slotOf(ops, "s2").status, "occupied");
  assert.deepEqual(
    { status: visitOf(ops, "w1").status, source: visitOf(ops, "w1").source, slotId: visitOf(ops, "w1").slotId },
    { status: "seated", source: "walk_in", slotId: "s2" },
  );
});

test("이용 불가 잠금은 사유가 있어야 하고, 이용 중인 자리는 잠글 수 없다", () => {
  rejected(sampleOps(NOW), { type: "block_slot", slotId: "s2", reason: " " });
  rejected(sampleOps(NOW), { type: "block_slot", slotId: "s1", reason: "점검" });
  let ops = ok(sampleOps(NOW), { type: "block_slot", slotId: "s2", reason: "테이블 흔들림" });
  assert.equal(slotOf(ops, "s2").blockedReason, "테이블 흔들림");
  ops = ok(ops, { type: "unblock_slot", slotId: "s2" });
  assert.equal(slotOf(ops, "s2").status, "available");
  assert.equal(slotOf(ops, "s2").blockedReason, undefined);
});

test("필수 확인이 걸린 요청은 체크 전에 완료되지 않는다", () => {
  const error = rejected(sampleOps(NOW), { type: "complete_request", requestId: "r2" });
  assert.match(error, /필수 확인/);
  let ops = ok(sampleOps(NOW), { type: "check_request", requestId: "r2" });
  ops = ok(ops, { type: "complete_request", requestId: "r2" });
  assert.equal(requestOf(ops, "r2").status, "done");
});

test("주의사항이 있는 손님의 새 요청에는 필수 확인이 기본으로 걸린다", () => {
  let ops = ok(sampleOps(NOW), { type: "confirm_arrival", visitId: "v2" });
  ops = ok(ops, { type: "add_request", id: "n1", slotId: "s4", text: "닭갈비 3인분" });
  assert.deepEqual(requestOf(ops, "n1").check, { text: "견과류 알레르기" });
  assert.equal(requestOf(ops, "n1").visitId, "v2");
  // 주의사항이 없는 손님의 요청에는 걸리지 않는다
  ops = ok(ops, { type: "add_request", id: "n2", slotId: "s1", text: "공기밥 1" });
  assert.equal(requestOf(ops, "n2").check, null);
});

test("보류한 요청은 남아 있고, 완료하면 보류가 풀린다", () => {
  let ops = ok(sampleOps(NOW), { type: "set_deferred", requestId: "r1", deferred: true });
  assert.equal(openRequests(ops, "s1").length, 2);
  ops = ok(ops, { type: "complete_request", requestId: "r1" });
  assert.equal(requestOf(ops, "r1").deferred, false);
  assert.equal(openRequests(ops, "s1").length, 1);
  rejected(ops, { type: "set_deferred", requestId: "r1", deferred: true });
});

test("거부된 동작은 원래 상태를 바꾸지 않는다", () => {
  const before = sampleOps(NOW);
  const snapshot = structuredClone(before);
  rejected(before, { type: "end_use", slotId: "s2" });
  rejected(before, { type: "add_visit", id: "x", source: "reservation", name: "", partySize: 0 });
  assert.deepEqual(before, snapshot);
});

test("지연: 접수 후 시작이 늦거나 시작 후 완료가 늦으면 지연이고, 보류한 요청은 아니다", () => {
  const MIN = 60_000;
  const base = { id: "x", visitId: null, slotId: null, text: "t", deferred: false, check: null, createdAt: NOW };
  const received = { ...base, status: "received" as const };
  assert.equal(isDelayed(received, NOW + DELAY_MIN.start * MIN), false);
  assert.equal(isDelayed(received, NOW + DELAY_MIN.start * MIN + 1), true);
  assert.equal(isDelayed({ ...received, deferred: true }, NOW + 60 * MIN), false);

  const started = { ...base, status: "in_progress" as const, startedAt: NOW + 4 * MIN };
  assert.equal(isDelayed(started, NOW + (4 + DELAY_MIN.finish) * MIN), false);
  assert.equal(isDelayed(started, NOW + (4 + DELAY_MIN.finish) * MIN + 1), true);
  assert.equal(isDelayed({ ...base, status: "done" as const }, NOW + 600 * MIN), false);
});

test("새 업체는 빈 상태에서 자리를 추가해 바로 운영할 수 있다", () => {
  let ops = emptyOps();
  for (let i = 0; i < 5; i++) ops = ok(ops, { type: "add_slot", id: `n${i}`, name: `자리 ${i + 1}`, capacity: 2 });
  assert.equal(ops.slots.length, 5);
  // 겹치지 않게 놓이고, 다섯 번째는 둘째 줄로 내려가며 배치도 높이 안에 들어온다
  assert.equal(new Set(ops.slots.map((s) => `${s.layout.x},${s.layout.y}`)).size, 5);
  assert.ok(ops.slots[4].layout.y > ops.slots[0].layout.y);
  assert.ok(ops.slots.every((s) => s.layout.y + s.layout.h <= ops.floor.h && s.layout.x + s.layout.w <= ops.floor.w));
  rejected(ops, { type: "add_slot", id: "dup", name: "자리 1", capacity: 2 });
  rejected(ops, { type: "add_slot", id: "bad", name: "새 자리", capacity: 0 });

  ops = ok(ops, { type: "seat_walk_in", visitId: "w1", slotId: "n0", partySize: 2 });
  assert.equal(slotOf(ops, "n0").status, "occupied");
});

test("배치가 있는 업체에 자리를 추가해도 기존 자리나 고정물과 겹치지 않는다", () => {
  for (const { business, ops: before } of samplePlatform(NOW)) {
    let ops = before;
    for (let i = 0; i < 3; i++) ops = ok(ops, { type: "add_slot", id: `n${i}`, name: `새 자리 ${i}`, capacity: 2 });
    const boxes = [...ops.slots.map((s) => s.layout), ...ops.floor.fixtures];
    for (const a of ops.slots.slice(-3).map((s) => s.layout)) {
      const hit = boxes.filter((b) => b !== a && a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h);
      assert.equal(hit.length, 0, `${business.id}: (${a.x},${a.y})`);
      assert.ok(a.y + a.h <= ops.floor.h);
    }
  }
});

test("예시 업체들의 데이터는 서로 일관된다", () => {
  for (const { business, ops } of samplePlatform(NOW)) {
    for (const v of ops.visits) {
      if (v.slotId) assert.ok(ops.slots.some((s) => s.id === v.slotId), `${business.id}: ${v.name}의 자리`);
    }
    for (const s of ops.slots) {
      const needsGuest = s.status === "occupied" || s.status === "held";
      assert.equal(occupant(ops, s.id) !== null, needsGuest, `${business.id}: ${s.name}`);
    }
  }
});

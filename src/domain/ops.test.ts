import assert from "node:assert/strict";
import { test } from "node:test";
import { applyCommand, DELAY_MIN, isDelayed, bookingClosed, dayClosed, occupant, openRequests, openSlotIds, openSlots, PAUSE_MIN, pausedUntil, upcomingToday, type Command, type Ops } from "./ops.ts";
import { bookingTimes, checkMenuItem, checkReview, dayStart, KINDS, ratingOf } from "./business.ts";
import { emptyOps, sampleBanners, sampleOps, samplePlatform } from "./sample.ts";
import { menuRanks, menuSales, platformStats, summarize } from "./summary.ts";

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

test("예약 시각은 30분 단위이고, 지금부터 30분 안의 시각과 영업 시간 밖은 빠진다", () => {
  const hours = { open: 11, close: 21 };
  const day = dayStart(NOW);
  const all = bookingTimes(hours, day, day);
  assert.equal(all.length, 20);
  assert.equal(all[0], day + 11 * 3_600_000);
  assert.equal(all.at(-1), day + 20.5 * 3_600_000);
  // 한국 시간 18:10에는 18:30은 빠지고 19:00부터 남는다
  const evening = bookingTimes(hours, day, day + (18 * 60 + 10) * 60_000);
  assert.equal(evening[0], day + 19 * 3_600_000);
  // 다음 날은 지금 시각과 상관없이 전부 고를 수 있다
  assert.equal(bookingTimes(hours, day + 24 * 3_600_000, day + 23 * 3_600_000).length, 20);
});

test("평점은 리뷰 별점의 평균이고, 리뷰가 없으면 0이다", () => {
  const r = (rating: number) => ({ id: "x", name: "n", rating, text: "t", createdAt: NOW });
  assert.deepEqual(ratingOf([r(5), r(4), r(3)]), { avg: 4, count: 3 });
  assert.deepEqual(ratingOf([]), { avg: 0, count: 0 });
});

test("리뷰는 별점 1~5와 다섯 글자 이상의 글이 있어야 받는다", () => {
  assert.equal(checkReview(5, "자리가 편했어요"), null);
  assert.ok(checkReview(0, "자리가 편했어요"));
  assert.ok(checkReview(6, "자리가 편했어요"));
  assert.ok(checkReview(4.5, "자리가 편했어요"));
  assert.ok(checkReview(4, "  좋아요  "));
});

test("손님이 앱에서 넣은 예약은 그 업체의 방문 목록에 방문 예정으로 들어간다", () => {
  const entry = samplePlatform(NOW).find((e) => e.business.id === "ongi")!;
  const at = bookingTimes(entry.business.hours, NOW + 24 * 3_600_000, NOW)[0];
  let ops = ok(entry.ops, { type: "add_visit", id: "b1", source: "reservation", name: "하늘", partySize: 2, scheduledAt: at, caution: "땅콩 알레르기" });
  assert.equal(visitOf(ops, "b1").status, "expected");
  assert.equal(visitOf(ops, "b1").scheduledAt, at);
  // 손님이 취소하면 관리자 화면에서도 취소로 보인다
  ops = ok(ops, { type: "cancel_visit", visitId: "b1" });
  assert.equal(visitOf(ops, "b1").status, "canceled");
});

test("가게의 약속에 동의하고 넣은 예약은 동의한 문구를 그대로 남긴다", () => {
  const entry = samplePlatform(NOW).find((e) => e.business.id === "parrot")!;
  assert.equal(entry.business.agree?.length, 3);
  const at = bookingTimes(entry.business.hours, NOW + 24 * 3_600_000, NOW)[0];
  const ops = ok(entry.ops, { type: "add_visit", id: "p1", source: "reservation", name: "하늘", partySize: 2, scheduledAt: at, agreed: entry.business.agree });
  assert.deepEqual(visitOf(ops, "p1").agreed, entry.business.agree);
  // 약속이 없는 가게의 예약에는 남기지 않는다
  assert.equal(visitOf(ok(entry.ops, { type: "add_visit", id: "p2", source: "reservation", name: "도윤", partySize: 2, scheduledAt: at, agreed: [] }), "p2").agreed, undefined);
});

test("자리 수 기준 시간대 예약: 겹치는 예약만큼 자리가 줄고, 다 차면 마감된다", () => {
  const MIN = 60_000;
  const T = NOW + 24 * 60 * MIN; // 다음 날
  const book = (ops: Ops, id: string, partySize: number, scheduledAt: number) =>
    ok(ops, { type: "add_visit", id, source: "reservation", name: id, partySize, scheduledAt });
  let ops = emptyOps();
  for (const [id, capacity] of [["a", 2], ["b", 2], ["c", 4]] as const) ops = ok(ops, { type: "add_slot", id, name: id, capacity });

  assert.equal(openSlots(ops, T, 2, 90, NOW), 3);
  assert.equal(openSlots(ops, T, 4, 90, NOW), 1);
  assert.equal(openSlots(ops, T, 5, 90, NOW), 0);

  // 두 명 예약은 2인석을 먼저 쓰므로 4인석은 남는다
  ops = book(ops, "v1", 2, T);
  assert.equal(openSlots(ops, T, 2, 90, NOW), 2);
  assert.equal(openSlots(ops, T, 4, 90, NOW), 1);

  // 60분 뒤의 네 명 예약은 이용 시간(90분)이 겹쳐 4인석을 막는다
  ops = book(ops, "v2", 4, T + 60 * MIN);
  assert.equal(openSlots(ops, T, 4, 90, NOW), 0);
  assert.equal(openSlots(ops, T, 2, 90, NOW), 1);
  // 90분 떨어진 시각은 겹치지 않는다
  assert.equal(openSlots(ops, T - 90 * MIN, 2, 90, NOW), 3);
  assert.equal(openSlots(ops, T + 150 * MIN, 4, 90, NOW), 1);

  ops = book(ops, "v3", 2, T);
  assert.equal(openSlots(ops, T, 2, 90, NOW), 0);
  // 취소하면 다시 열린다
  ops = ok(ops, { type: "cancel_visit", visitId: "v3" });
  assert.equal(openSlots(ops, T, 2, 90, NOW), 1);

  // 자리를 홀드한 예약은 인원과 상관없이 그 자리를 막는다
  ops = ok(ops, { type: "assign_slot", visitId: "v1", slotId: "c" });
  assert.equal(openSlots(ops, T - 60 * MIN, 4, 90, NOW), 0);
  assert.equal(openSlots(ops, T - 60 * MIN, 2, 90, NOW), 2);

  // 지금 이용 불가인 자리는 같은 날 예약에서만 빠진다
  ops = ok(ops, { type: "block_slot", slotId: "a", reason: "수리" });
  assert.equal(openSlots(ops, NOW + 60 * MIN, 2, 90, NOW), 2);
  assert.equal(openSlots(ops, T + 300 * MIN, 2, 90, NOW), 3);
});

test("손님이 고를 수 있는 자리: 다른 손님이 고른 자리와, 내주면 기존 예약이 앉지 못하게 되는 자리는 빠진다", () => {
  const T = NOW + 24 * 3_600_000;
  let ops = emptyOps();
  for (const [id, capacity] of [["a", 2], ["b", 2], ["c", 4]] as const) ops = ok(ops, { type: "add_slot", id, name: id, capacity });
  assert.deepEqual(openSlotIds(ops, T, 2, 90, NOW), ["a", "b", "c"]);
  assert.deepEqual(openSlotIds(ops, T, 3, 90, NOW), ["c"]);

  // 자리를 고른 예약은 그 자리를 막지만, 자리 상태는 그대로다 (오늘 손님을 받는 데 지장이 없다)
  ops = ok(ops, { type: "add_visit", id: "v1", source: "reservation", name: "하늘", partySize: 2, scheduledAt: T, wantSlotId: "a" });
  assert.equal(visitOf(ops, "v1").wantSlotId, "a");
  assert.equal(slotOf(ops, "a").status, "available");
  assert.equal(occupant(ops, "a"), null);
  assert.deepEqual(openSlotIds(ops, T, 2, 90, NOW), ["b", "c"]);
  assert.deepEqual(openSlotIds(ops, T + 90 * 60_000, 2, 90, NOW), ["a", "b", "c"]);

  // 자리를 고르지 않은 네 명 예약이 있으면 4인석은 그 팀 몫이라 두 명이 고를 수 없다
  ops = ok(ops, { type: "add_visit", id: "v2", source: "reservation", name: "도윤", partySize: 4, scheduledAt: T });
  assert.deepEqual(openSlotIds(ops, T, 2, 90, NOW), ["b"]);
  assert.equal(openSlots(ops, T, 2, 90, NOW), 1);
  rejected(ops, { type: "add_visit", id: "v3", source: "reservation", name: "지안", partySize: 2, scheduledAt: T, wantSlotId: "없는 자리" });

  // 직원이 고른 자리에 배정하면 평소처럼 홀드된다
  ops = ok(ops, { type: "assign_slot", visitId: "v1", slotId: "a" });
  assert.equal(slotOf(ops, "a").status, "held");
});

test("미리 고른 메뉴는 자리에 앉는 순간 그 자리의 요청으로 올라가고, 전한 말과 주의사항이 함께 간다", () => {
  let ops = ok(sampleOps(NOW), {
    type: "add_visit",
    id: "b1",
    source: "reservation",
    name: "하늘",
    partySize: 2,
    scheduledAt: NOW + 60_000,
    note: "오이는 빼 주세요",
    caution: "땅콩 알레르기",
    order: [{ name: "닭갈비", qty: 2 }, { name: "볶음밥", qty: 1 }],
  });
  assert.equal(ops.requests.some((r) => r.visitId === "b1"), false);
  // 도착만 확인했을 때는 아직 자리가 없으므로 올리지 않는다
  ops = ok(ops, { type: "confirm_arrival", visitId: "b1" });
  assert.equal(ops.requests.some((r) => r.visitId === "b1"), false);
  ops = ok(ops, { type: "assign_slot", visitId: "b1", slotId: "s2" });
  const r = ops.requests.find((x) => x.visitId === "b1")!;
  assert.equal(r.text, "닭갈비 2, 볶음밥 1 (오이는 빼 주세요)");
  assert.equal(r.slotId, "s2");
  assert.deepEqual(r.check, { text: "땅콩 알레르기" });
  assert.equal(r.status, "received");

  // 자리를 미리 홀드해 둔 손님은 방문 확인과 동시에 올라간다
  let held = ok(sampleOps(NOW), { type: "add_visit", id: "b2", source: "reservation", name: "도윤", partySize: 2, scheduledAt: NOW, order: [{ name: "막국수", qty: 2 }] });
  held = ok(held, { type: "assign_slot", visitId: "b2", slotId: "s5" });
  assert.equal(held.requests.some((x) => x.visitId === "b2"), false);
  held = ok(held, { type: "confirm_arrival", visitId: "b2" });
  assert.equal(held.requests.find((x) => x.visitId === "b2")!.text, "막국수 2");

  rejected(ops, { type: "add_visit", id: "b3", source: "reservation", name: "지안", partySize: 2, scheduledAt: NOW, order: [{ name: "닭갈비", qty: 0 }] });
  assert.equal(checkMenuItem("닭갈비", 13000), null);
  assert.equal(checkMenuItem("상담", 0), null);
  assert.ok(checkMenuItem(" ", 1000));
  assert.ok(checkMenuItem("닭갈비", -1));
  assert.ok(checkMenuItem("닭갈비", 99.5));
});

test("결산: 오늘의 예약과 결과, 다가오는 7일, 미리 고른 메뉴의 예상 금액을 센다", () => {
  const DAY = 24 * 3_600_000;
  let ops = sampleOps(NOW);
  let s = summarize(ops, NOW);
  assert.deepEqual(s.today.reserved, { count: 4, people: 11 });
  assert.deepEqual(s.today.came, { count: 1, people: 2 });
  assert.deepEqual(s.today.waiting, { count: 3, people: 9 });
  assert.deepEqual(s.slots, { total: 6, occupied: 1, held: 1, blocked: 1 });
  assert.deepEqual(s.requests, { open: 3, deferred: 1, delayed: 0 });
  assert.deepEqual(s.upcoming.map((d) => d.people), [11, 0, 0, 0, 0, 0, 0]);

  // 내일 예약 둘(하나는 메뉴를 미리 고름), 오늘 현장 손님 하나, 오늘 노쇼와 취소 하나씩
  ops = ok(ops, { type: "add_visit", id: "t1", source: "reservation", name: "하늘", partySize: 3, scheduledAt: NOW + DAY, order: [{ name: "닭갈비", qty: 3, price: 13000 }, { name: "볶음밥", qty: 1, price: 3000 }] });
  ops = ok(ops, { type: "add_visit", id: "t2", source: "reservation", name: "도윤", partySize: 2, scheduledAt: NOW + DAY, order: [{ name: "닭갈비", qty: 2, price: 13000 }] });
  ops = ok(ops, { type: "add_visit", id: "t3", source: "reservation", name: "지안", partySize: 5, scheduledAt: NOW + DAY });
  ops = ok(ops, { type: "cancel_visit", visitId: "t3" });
  ops = ok(ops, { type: "seat_walk_in", visitId: "w1", slotId: "s2", partySize: 2 });
  ops = ok(ops, { type: "mark_no_show", visitId: "v3" });
  ops = ok(ops, { type: "cancel_visit", visitId: "v4" });
  s = summarize(ops, NOW);
  assert.deepEqual(s.today.reserved, { count: 3, people: 7 });
  assert.deepEqual(s.today.walkIn, { count: 1, people: 2 });
  assert.deepEqual(s.today.came, { count: 2, people: 4 });
  assert.equal(s.today.noShow, 1);
  assert.equal(s.today.canceled, 1);
  // 취소한 예약은 다가오는 예약과 예상 금액에서 빠진다
  assert.deepEqual(s.upcoming.slice(0, 2), [
    { day: dayStart(NOW), count: 2, people: 5 },
    { day: dayStart(NOW) + DAY, count: 2, people: 5 },
  ]);
  assert.deepEqual(s.orders.lines, [
    { name: "닭갈비", qty: 5, amount: 65000 },
    { name: "볶음밥", qty: 1, amount: 3000 },
  ]);
  assert.equal(s.orders.total, 68000);
});

test("붐빌 때 오늘의 앱 예약을 막고 다시 열 수 있다. 내일 이후와 직원이 넣는 예약은 그대로다", () => {
  const DAY = 24 * 3_600_000;
  const entry = samplePlatform(NOW).find((e) => e.business.id === "ongi")!;
  const later = NOW + 3 * 3_600_000; // 같은 날 오후
  assert.ok(openSlots(entry.ops, later, 2, 90, NOW) > 0);
  rejected(entry.ops, { type: "open_booking" });

  let ops = ok(entry.ops, { type: "close_booking" });
  assert.equal(bookingClosed(ops, NOW), true);
  assert.equal(openSlots(ops, later, 2, 90, NOW), 0);
  assert.deepEqual(openSlotIds(ops, later, 2, 90, NOW), []);
  assert.ok(openSlots(ops, later + DAY, 2, 90, NOW) > 0);
  rejected(ops, { type: "close_booking" });
  // 직원은 막아 둔 날에도 전화 예약을 넣을 수 있다
  ops = ok(ops, { type: "add_visit", id: "p1", source: "reservation", name: "전화 예약", partySize: 2, scheduledAt: later });
  // 날이 바뀌면 저절로 풀린다
  assert.equal(bookingClosed(ops, NOW + DAY), false);
  assert.ok(openSlots(ops, later + DAY, 2, 90, NOW + DAY) > 0);

  ops = ok(ops, { type: "open_booking" });
  assert.ok(openSlots(ops, later, 2, 90, NOW) > 0);
});

test("지금 꽉 찼을 때 앞으로 한 시간의 앱 예약만 막고, 바로 다시 열거나 시간이 지나면 풀린다", () => {
  const HOUR = 3_600_000;
  const entry = samplePlatform(NOW).find((e) => e.business.id === "ongi")!;
  const soon = NOW + 30 * 60_000;
  const later = NOW + 2 * HOUR;
  assert.ok(openSlots(entry.ops, soon, 2, 90, NOW) > 0);
  rejected(entry.ops, { type: "resume_booking" });

  let ops = ok(entry.ops, { type: "pause_booking" });
  assert.equal(pausedUntil(ops, NOW), NOW + PAUSE_MIN * 60_000);
  assert.equal(bookingClosed(ops, NOW), true);
  assert.equal(openSlots(ops, soon, 2, 90, NOW), 0);
  assert.deepEqual(openSlotIds(ops, soon, 2, 90, NOW), []);
  assert.ok(openSlots(ops, later, 2, 90, NOW) > 0, "한 시간 뒤의 예약은 그대로 받는다");
  assert.equal(dayClosed(ops, NOW), false);

  // 실수로 눌렀으면 바로 다시 연다
  const undone = ok(ops, { type: "resume_booking" });
  assert.equal(pausedUntil(undone, NOW), null);
  assert.ok(openSlots(undone, soon, 2, 90, NOW) > 0);

  // 한 시간이 지나면 저절로 풀린다
  assert.equal(pausedUntil(ops, NOW + HOUR), null);
  assert.equal(bookingClosed(ops, NOW + HOUR), false);

  // 막아 둔 동안에도 오늘을 통째로 막을 수 있고, 다시 열면 둘 다 풀린다
  ops = ok(ops, { type: "close_booking" });
  rejected(ops, { type: "pause_booking" });
  ops = ok(ops, { type: "open_booking" });
  assert.equal(bookingClosed(ops, NOW), false);
  assert.equal(pausedUntil(ops, NOW), null);
});

test("오늘 남은 예약은 오늘의 방문 예정·지각 예약만 시각 순으로 센다", () => {
  const HOUR = 3_600_000;
  let ops = emptyOps();
  ops = ok(ops, { type: "add_visit", id: "b", source: "reservation", name: "둘째", partySize: 2, scheduledAt: NOW + 2 * HOUR });
  ops = ok(ops, { type: "add_visit", id: "a", source: "reservation", name: "첫째", partySize: 4, scheduledAt: NOW + HOUR });
  ops = ok(ops, { type: "add_visit", id: "t", source: "reservation", name: "내일", partySize: 2, scheduledAt: NOW + 24 * HOUR });
  ops = ok(ops, { type: "add_visit", id: "c", source: "reservation", name: "취소", partySize: 2, scheduledAt: NOW + 3 * HOUR });
  ops = ok(ops, { type: "cancel_visit", visitId: "c" });
  assert.deepEqual(upcomingToday(ops, NOW).map((v) => v.id), ["a", "b"]);
});

test("미용실은 디자이너를 골라 예약한다: 고른 디자이너의 그 시간만 막히고 다른 디자이너는 열려 있다", () => {
  const T = NOW + 24 * 3_600_000;
  const salon = samplePlatform(NOW).find((e) => e.business.id === "gyeol")!;
  assert.equal(KINDS[salon.business.kind].booking, "person");
  // 부동산도 상담석이 아니라 담당 중개사를 고른다
  assert.equal(KINDS.realestate.booking, "person");
  assert.ok(samplePlatform(NOW).find((e) => e.business.kind === "realestate")!.ops.slots.every((s) => s.capacity === 1 && s.note));
  assert.equal(KINDS.restaurant.booking, "floor");
  assert.equal(KINDS.pcbang.booking, "floor");
  const [yuna, dohyeon] = salon.ops.slots;
  assert.ok(salon.ops.slots.every((s) => s.capacity === 1 && s.note));

  const ops = ok(salon.ops, { type: "add_visit", id: "b1", source: "reservation", name: "하늘", partySize: 1, scheduledAt: T, wantSlotId: yuna.id, order: [{ name: "컷", qty: 1, price: 30000 }] });
  assert.equal(openSlotIds(ops, T, 1, 60, NOW).includes(yuna.id), false);
  assert.equal(openSlotIds(ops, T, 1, 60, NOW).includes(dohyeon.id), true);
  // 한 시간 뒤에는 같은 디자이너를 다시 고를 수 있다
  assert.equal(openSlotIds(ops, T + 3_600_000, 1, 60, NOW).includes(yuna.id), true);
});

test("PC방 예시 배치: 좌석끼리 겹치지 않고, 인원에 맞는 좌석만 고를 수 있다", () => {
  const pc = samplePlatform(NOW).find((e) => e.business.id === "playzone")!;
  const T = NOW + 24 * 3_600_000;
  const boxes = pc.ops.slots.map((s) => s.layout);
  for (const a of boxes) {
    assert.ok(a.desk, "모든 좌석에 모니터 방향이 있다");
    assert.ok(a.x + a.w <= pc.ops.floor.w && a.y + a.h <= pc.ops.floor.h);
    assert.equal(boxes.filter((b) => b !== a && a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h).length, 0);
  }
  // 혼자는 어느 좌석이든, 두 명은 커플석과 팀룸, 다섯 명은 팀룸만
  assert.equal(openSlotIds(pc.ops, T, 1, 120, NOW).length, pc.ops.slots.length);
  assert.deepEqual(openSlotIds(pc.ops, T, 2, 120, NOW), ["c1", "c2", "t1", "t2"]);
  assert.deepEqual(openSlotIds(pc.ops, T, 5, 120, NOW), ["t1", "t2"]);
  assert.equal(openSlotIds(pc.ops, T, 6, 120, NOW).length, 0);
});

test("예시 업체들의 데이터는 서로 일관된다", () => {
  const entries = samplePlatform(NOW);
  assert.equal(new Set(entries.map((e) => e.business.id)).size, entries.length);
  for (const b of sampleBanners) assert.ok(entries.some((e) => e.business.id === b.businessId), b.title);
  for (const { business, ops, reviews } of entries) {
    assert.ok(ops.slots.length > 0, business.id);
    assert.ok(business.menu.length > 0, `${business.id}: 메뉴`);
    for (const r of reviews) assert.ok(Number.isInteger(r.rating) && r.rating >= 1 && r.rating <= 5, `${business.id}: 별점`);
    for (const v of ops.visits) {
      if (v.slotId) assert.ok(ops.slots.some((s) => s.id === v.slotId), `${business.id}: ${v.name}의 자리`);
    }
    for (const s of ops.slots) {
      const needsGuest = s.status === "occupied" || s.status === "held";
      assert.equal(occupant(ops, s.id) !== null, needsGuest, `${business.id}: ${s.name}`);
    }
  }
});

test("손님 예약에서 숨긴 자리는 앱 예약이 쓰지 못하고, 다시 보이면 돌아온다", () => {
  const T = NOW + 24 * 3_600_000;
  // 온기식탁: 1인석 둘(s1, s2), 2인석 둘(s3, s4), 4인석 하나(s5)
  const entry = samplePlatform(NOW).find((e) => e.business.id === "ongi")!;
  const at = [T, 2, 90, NOW] as const;
  assert.equal(openSlots(entry.ops, ...at), 3);
  let ops = ok(entry.ops, { type: "hide_slot", slotId: "s5" });
  assert.equal(openSlots(ops, ...at), 2);
  assert.ok(!openSlotIds(ops, ...at).includes("s5"));
  // 가게가 숨긴 자리에 앉히기로 한 예약은 앱 예약의 자리를 줄이지 않는다
  ops = ok(ops, { type: "add_visit", id: "b1", source: "reservation", name: "하늘", partySize: 4, scheduledAt: T, wantSlotId: "s5" });
  assert.equal(openSlots(ops, ...at), 2);
  ops = ok(ops, { type: "show_slot", slotId: "s5" });
  assert.equal(slotOf(ops, "s5").hidden, undefined);
  // 다시 보이면 그 예약이 s5를 차지한 것으로 센다
  assert.equal(openSlots(ops, ...at), 2);
  assert.ok(!openSlotIds(ops, ...at).includes("s5"));
  rejected(ops, { type: "hide_slot", slotId: "없는 자리" });
});

test("예약하면서 고른 기분은 방문에 남는다", () => {
  const add = (mood?: string) => visitOf(ok(emptyOps(), { type: "add_visit", id: "b1", source: "reservation", name: "하늘", partySize: 2, scheduledAt: NOW, mood }), "b1").mood;
  assert.equal(add(" 데이트 "), "데이트");
  assert.equal(add("  "), undefined);
  assert.equal(add(), undefined);
  assert.ok(KINDS.restaurant.moods!.length > 0);
});

test("결산: 지연된 요청을 오래 기다린 것부터 보여 준다. 보류한 것은 뺀다", () => {
  const MIN = 60_000;
  // 예시: r1 진행 중(시작 3분 전), r2 접수됨(2분 전), r3 접수됨·보류(1분 전)
  const ops = sampleOps(NOW);
  assert.deepEqual(summarize(ops, NOW).late, []);
  // 20분 뒤: r1은 시작한 지 23분(기준 15분), r2는 접수한 지 22분(기준 5분)
  const late = summarize(ops, NOW + 20 * MIN).late;
  assert.deepEqual(late.map((r) => [r.id, r.slot, r.started]), [["r1", "A-1", true], ["r2", "B-1", false]]);
  assert.equal(late[0].since, NOW - 3 * MIN);
  assert.equal(summarize(ops, NOW + 20 * MIN).requests.delayed, 2);
});

test("상관없음으로 예약할 때 자동으로 정한 사람은 손님이 고른 것과 구분한다", () => {
  const add = (extra: object) => visitOf(ok(samplePlatform(NOW).find((e) => e.business.id === "gyeol")!.ops, { type: "add_visit", id: "b1", source: "reservation", name: "하늘", partySize: 1, scheduledAt: NOW, ...extra }), "b1");
  assert.equal(add({ wantSlotId: "s1", wantAuto: true }).wantAuto, true);
  assert.equal(add({ wantSlotId: "s1" }).wantAuto, undefined);
  // 정해 둔 사람이 없으면 표시도 없다
  assert.equal(add({ wantAuto: true }).wantAuto, undefined);
});

test("인기 순위: 판매량이 많은 순서로 3위까지. 미리 고른 수량을 더하고, 취소한 예약과 하나도 안 팔린 메뉴는 뺀다", () => {
  const menu = [
    { id: "m1", name: "닭갈비", price: 13000, sold: 10 },
    { id: "m2", name: "볶음밥", price: 3000, sold: 10 },
    { id: "m3", name: "막국수", price: 9000, sold: 4 },
    { id: "m4", name: "계란찜", price: 4000, sold: 3 },
    { id: "m5", name: "사이다", price: 2000 },
  ];
  // 수량이 같으면 메뉴에 올린 순서
  assert.deepEqual(menuRanks(menu, []), { m1: 1, m2: 2, m3: 3 });
  let ops = ok(emptyOps(), { type: "add_visit", id: "a", source: "reservation", name: "하늘", partySize: 2, scheduledAt: NOW, order: [{ name: "계란찜", qty: 2 }, { name: "볶음밥", qty: 1 }] });
  ops = ok(ops, { type: "add_visit", id: "b", source: "reservation", name: "도윤", partySize: 2, scheduledAt: NOW, order: [{ name: "막국수", qty: 9 }] });
  ops = ok(ops, { type: "cancel_visit", visitId: "b" });
  assert.deepEqual(menuSales(menu, ops.visits), { m1: 10, m2: 11, m3: 4, m4: 5, m5: 0 });
  assert.deepEqual(menuRanks(menu, ops.visits), { m2: 1, m1: 2, m4: 3 });
  assert.deepEqual(menuRanks([{ id: "x", name: "새 메뉴", price: 0 }], []), {});
});

test("플랫폼 통계: 가게마다의 숫자와 합계. 평균 별점은 리뷰 수로 가중한다", () => {
  const entries = samplePlatform(NOW);
  const stats = platformStats(entries, NOW);
  assert.equal(stats.total.stores, entries.length);
  const bunsik = stats.stores.find((s) => s.id === "22bunsik")!;
  // 가게의 결산과 같은 숫자다
  assert.equal(bunsik.todayReserved, summarize(entries.find((e) => e.business.id === "22bunsik")!.ops, NOW).today.reserved.count);
  assert.equal(bunsik.reviews, 3);
  assert.equal(bunsik.sold, 182 + 96 + 61 + 38);
  assert.equal(stats.total.todayReserved, stats.stores.reduce((n, s) => n + s.todayReserved, 0));
  assert.equal(stats.total.reviews, entries.reduce((n, e) => n + e.reviews.length, 0));
  const all = entries.flatMap((e) => e.reviews);
  assert.ok(Math.abs(stats.total.rating - all.reduce((n, r) => n + r.rating, 0) / all.length) < 1e-9);
  assert.equal(platformStats([], NOW).total.rating, 0);
});

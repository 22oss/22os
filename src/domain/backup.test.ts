import assert from "node:assert/strict";
import { test } from "node:test";
import { backupText, phoneTail } from "./backup.ts";
import { KINDS } from "./business.ts";
import type { Ops } from "./ops.ts";

const MIN = 60_000;
// 한국 시간 2026년 11월 29일 14:00
const now = Date.UTC(2026, 10, 29, 5, 0);
const labels = KINDS.restaurant.labels;
const layout = { x: 0, y: 0, w: 1, h: 1 };

const ops: Ops = {
  slots: [
    { id: "t1", name: "T1", capacity: 4, status: "occupied", since: now - 25 * MIN, layout },
    { id: "t2", name: "T2", capacity: 2, status: "held", layout },
    { id: "t3", name: "T3", capacity: 2, status: "blocked", blockedReason: "의자 수리", layout },
    { id: "t4", name: "T4", capacity: 2, status: "available", layout },
  ],
  visits: [
    { id: "v2", source: "reservation", name: "이영희", partySize: 2, scheduledAt: now + 30 * MIN, status: "expected", slotId: "t2" },
    {
      id: "v1",
      source: "reservation",
      name: "김민수",
      partySize: 4,
      phone: "010-1234-5678",
      caution: "땅콩 알레르기",
      scheduledAt: now - 60 * MIN,
      status: "seated",
      slotId: "t1",
      order: [{ name: "닭갈비", qty: 2 }],
    },
    { id: "v3", source: "walk_in", name: "현장 손님", partySize: 3, arrivedAt: now - 5 * MIN, status: "arrived", slotId: null },
    { id: "v4", source: "reservation", name: "박지훈", partySize: 2, scheduledAt: now + 90 * MIN, status: "expected", slotId: null, wantSlotId: "t4", note: "창가 자리면 좋겠어요" },
    // 어제 방문은 들어가지 않는다
    { id: "v0", source: "reservation", name: "어제 손님", partySize: 2, scheduledAt: now - 24 * 60 * MIN, status: "left", slotId: null },
  ],
  requests: [
    { id: "r1", visitId: "v1", slotId: "t1", text: "닭갈비 2", status: "in_progress", deferred: false, check: { text: "땅콩 알레르기" }, createdAt: now - 30 * MIN, startedAt: now - 20 * MIN },
    { id: "r2", visitId: null, slotId: null, text: "전화 문의 회신", status: "received", deferred: true, check: null, createdAt: now - 40 * MIN },
    // 끝난 요청은 들어가지 않는다
    { id: "r3", visitId: "v1", slotId: "t1", text: "물 2", status: "done", deferred: false, check: null, createdAt: now - 50 * MIN, doneAt: now - 45 * MIN },
  ],
  floor: { w: 10, h: 10, fixtures: [] },
};

test("비상 백업: 오늘 방문, 자리 상태, 끝나지 않은 요청을 기준 시각과 함께 글로 만든다", () => {
  assert.equal(
    backupText("테스트 식당", labels, ops, now),
    [
      "[비상 백업] 테스트 식당",
      "11월 29일 14:00 기준. 이 뒤에 바꾼 내용은 들어 있지 않습니다.",
      "",
      "오늘 방문 4건",
      "- 13:00 김민수 4명 (전화 뒤 5678): 이용 중, T1, 주의: 땅콩 알레르기, 미리 고른 메뉴: 닭갈비 2",
      "- 13:55 현장 손님 3명: 현장 방문, 도착",
      "- 14:30 이영희 2명: 방문 예정, T2",
      "- 15:30 박지훈 2명: 방문 예정, 원하는 테이블: T4, 전할 말: 창가 자리면 좋겠어요",
      "",
      "테이블 상태 (이용 중 1/4)",
      "- T1: 이용 중, 김민수 4명, 25분째",
      "- T2: 예약 홀드, 이영희 2명, 14:30 예약",
      "- T3: 이용 불가, 사유: 의자 수리",
      "- T4: 이용 가능",
      "",
      "끝나지 않은 주문 1건",
      "- T1 닭갈비 2: 진행 중, 시작한 지 20분, 지연, 필수 확인: 땅콩 알레르기 (아직 확인 안 함)",
      "",
      "나중에 처리할 주문 1건",
      "- 테이블 없음 전화 문의 회신: 접수, 접수한 지 40분",
    ].join("\n"),
  );
});

test("비상 백업: 방문과 요청이 없으면 없다고 적고, 보류한 요청이 없으면 그 칸을 뺀다", () => {
  const text = backupText("빈 가게", labels, { slots: [], visits: [], requests: [], floor: { w: 1, h: 1, fixtures: [] } }, now);
  assert.ok(text.includes("오늘 방문 0건\n- 없음"));
  assert.ok(text.includes("테이블 상태 (이용 중 0/0)"));
  assert.ok(text.endsWith("끝나지 않은 주문 0건\n- 없음"));
  assert.ok(!text.includes("나중에 처리할"));
});

test("비상 백업: 전화번호는 뒤 4자리만 적는다", () => {
  assert.equal(phoneTail("010-1234-5678"), "5678");
  assert.equal(phoneTail("01012345678"), "5678");
  assert.equal(phoneTail("12"), "");
  assert.equal(phoneTail(undefined), "");
});

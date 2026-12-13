import assert from "node:assert/strict";
import { test } from "node:test";
import { josa, spokenTime } from "./format.ts";

const kst = (h: number, m: number) => Date.UTC(2026, 11, 6, h - 9, m);

test("시각을 말하듯 쓴다: 정각은 분을 빼고, 낮 12시와 밤 12시를 구분한다", () => {
  assert.equal(spokenTime(kst(17, 0)), "오후 5시");
  assert.equal(spokenTime(kst(18, 30)), "오후 6시 30분");
  assert.equal(spokenTime(kst(9, 5)), "오전 9시 5분");
  assert.equal(spokenTime(kst(12, 0)), "오후 12시");
  assert.equal(spokenTime(kst(24, 0)), "오전 12시");
});

test("받침에 맞는 조사를 붙인다", () => {
  assert.equal(josa("담당 중개사", "과/와"), "담당 중개사와");
  assert.equal(josa("상담", "을/를"), "상담을");
  assert.equal(josa("디자이너", "이/가"), "디자이너가");
  assert.equal(josa("테이블", "이/가"), "테이블이");
  // 숫자는 읽는 소리로 정한다: 1(일)은 받침이 있고 2(이)는 없다
  assert.equal(josa("A-1", "을/를"), "A-1을");
  assert.equal(josa("팀룸 2", "을/를"), "팀룸 2를");
  // 읽는 법을 모르는 끝 글자는 둘 다 적는다
  assert.equal(josa("Room B", "을/를"), "Room B을(를)");
});

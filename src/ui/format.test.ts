import assert from "node:assert/strict";
import { test } from "node:test";
import { spokenTime } from "./format.ts";

const kst = (h: number, m: number) => Date.UTC(2026, 11, 6, h - 9, m);

test("시각을 말하듯 쓴다: 정각은 분을 빼고, 낮 12시와 밤 12시를 구분한다", () => {
  assert.equal(spokenTime(kst(17, 0)), "오후 5시");
  assert.equal(spokenTime(kst(18, 30)), "오후 6시 30분");
  assert.equal(spokenTime(kst(9, 5)), "오전 9시 5분");
  assert.equal(spokenTime(kst(12, 0)), "오후 12시");
  assert.equal(spokenTime(kst(24, 0)), "오전 12시");
});

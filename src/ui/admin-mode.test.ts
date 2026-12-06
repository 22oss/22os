import assert from "node:assert/strict";
import { test } from "node:test";
import { parseMode } from "./admin-mode.ts";

test("isSeniorMode 값과 예전 키 값을 같은 모드로 읽는다", () => {
  assert.equal(parseMode("true"), "senior");
  assert.equal(parseMode("false"), "normal");
  assert.equal(parseMode("senior"), "senior");
  assert.equal(parseMode("normal"), "normal");
  assert.equal(parseMode(null), "unset");
  assert.equal(parseMode("yes"), "unset");
});

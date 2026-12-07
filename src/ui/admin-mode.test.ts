import assert from "node:assert/strict";
import { test } from "node:test";
import { parseMode } from "./admin-mode.ts";
import { MODE_KEY, MODE_SCRIPT, OLD_MODE_KEY } from "./mode-script.ts";

test("isSeniorMode 값과 예전 키 값을 같은 모드로 읽는다", () => {
  assert.equal(parseMode("true"), "senior");
  assert.equal(parseMode("false"), "normal");
  assert.equal(parseMode("senior"), "senior");
  assert.equal(parseMode("normal"), "normal");
  assert.equal(parseMode(null), "unset");
  assert.equal(parseMode("yes"), "unset");
});

/** 페이지를 그리기 전에 도는 스크립트를 가짜 저장소에서 돌려 <html data-mode>에 적힌 값을 돌려준다 */
function runScript(saved: Record<string, string>, broken = false): string | undefined {
  const storage = {
    getItem: (k: string) => {
      if (broken) throw new Error("저장소를 쓸 수 없음");
      return saved[k] ?? null;
    },
  };
  const html = { dataset: {} as Record<string, string> };
  new Function("localStorage", "document", MODE_SCRIPT)(storage, { documentElement: html });
  return html.dataset.mode;
}

test("화면을 그리기 전의 스크립트도 parseMode와 같은 모드를 고른다", () => {
  for (const value of ["true", "false", "senior", "normal", "yes"]) {
    assert.equal(runScript({ [MODE_KEY]: value }), parseMode(value), `isSeniorMode=${value}`);
    assert.equal(runScript({ [OLD_MODE_KEY]: value }), parseMode(value), `예전 키=${value}`);
  }
  // 지금 키가 있으면 예전 키는 보지 않는다
  assert.equal(runScript({ [MODE_KEY]: "false", [OLD_MODE_KEY]: "senior" }), "normal");
  // 처음 온 기기와 저장소를 못 쓰는 브라우저에는 첫 화면 분기를 띄운다
  assert.equal(runScript({}), "unset");
  assert.equal(runScript({}, true), "unset");
});

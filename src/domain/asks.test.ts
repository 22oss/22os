import assert from "node:assert/strict";
import { test } from "node:test";
import { askNote, parseAsks, reuseAsks } from "./asks.ts";

test("칩과 한 줄 메모를 가게에 전할 한 줄로 합친다", () => {
  assert.equal(askNote({ chips: ["조용히 진행", "상담 먼저"], text: " 앞머리는 그대로 " }), "조용히 진행 · 상담 먼저 · 앞머리는 그대로");
  assert.equal(askNote({ chips: [], text: "" }), "");
});

test("다른 가게의 요청을 불러오면 이 가게에 없는 칩은 건너뛴다", () => {
  const saved = { chips: ["조용히 진행", "교감존 거리감"], text: "늦을 수 있어요" };
  assert.deepEqual(reuseAsks(saved, ["조용히 진행", "상담 먼저"]), { chips: ["조용히 진행"], text: "늦을 수 있어요" });
  assert.deepEqual(reuseAsks(saved, []), { chips: [], text: "늦을 수 있어요" });
});

test("저장된 값이 깨졌거나 비어 있으면 없는 것으로 본다", () => {
  assert.deepEqual(parseAsks('{"chips":["조용히 진행"],"text":""}'), { chips: ["조용히 진행"], text: "" });
  assert.equal(parseAsks(null), null);
  assert.equal(parseAsks("{"), null);
  assert.equal(parseAsks('{"chips":"조용히","text":""}'), null);
  assert.equal(parseAsks('{"chips":[],"text":"  "}'), null);
});

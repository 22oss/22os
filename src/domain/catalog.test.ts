import assert from "node:assert/strict";
import { test } from "node:test";
import { cleanTexts, toEntries, toTexts, type BusinessRow, type TextColumns } from "./catalog.ts";
import { sampleOps } from "./sample.ts";

const row = (id: string): BusinessRow => ({
  id,
  name: "22분식당",
  kind: "restaurant",
  area: "성수",
  intro: "",
  tags: ["한식"],
  open_hour: 11,
  close_hour: 21,
  floor: { w: 1480, h: 800, fixtures: [] },
  image: id === "new" ? "/images/a.jpg" : null,
  image_credit: id === "new" ? "example.com" : null,
  slot_label: id === "new" ? "교감존·좌석" : null,
  menu_label: null,
  schedule_notice: id === "new" ? "낮잠 시간에는 예약을 받지 않습니다." : null,
  agree_items: id === "new" ? ["입실 전 손 소독"] : [],
  site_rule: id === "new" ? "90분 동안 자리 유지" : null,
  ask_chips: id === "new" ? ["안쪽 자리", "조용히 식사"] : [],
  slots: [
    { id: "s1", name: "A-1", capacity: 2, note: null, layout: { x: 0, y: 0, w: 10, h: 10 } },
    { id: "s9", name: "새 자리", capacity: 4, note: "창가", layout: { x: 20, y: 0, w: 10, h: 10 } },
  ],
  menu_items: [
    { id: "m1", name: "닭갈비", price: 13000, note: null, except_slots: [], popular: true, sold: 182, photo: "menu/22bunsik/p1.jpg" },
    { id: "m2", name: "볶음밥", price: 3000, note: "1인분", except_slots: [], popular: false, sold: 0, photo: null },
  ],
  reviews: [
    { id: "r1", name: "민희", rating: 5, text: "좋아요", created_at: "2026-11-28T00:00:00+00:00", user_id: null, photos: [] },
    { id: "r2", name: "정훈", rating: 4, text: "맛있어요", created_at: "2026-11-29T00:00:00+00:00", user_id: "u-1", photos: ["review/u-1/a.jpg"] },
  ],
});

test("DB에서 읽은 가게를 화면이 쓰는 모양으로 바꾼다", () => {
  const [entry] = toEntries([row("new")], []);
  assert.deepEqual(entry.business.hours, { open: 11, close: 21 });
  assert.deepEqual(entry.business.image, { src: "/images/a.jpg", credit: "example.com" });
  assert.deepEqual(entry.business.menu, [
    { id: "m1", name: "닭갈비", price: 13000, note: undefined, except: [], popular: true, sold: 182, photo: "menu/22bunsik/p1.jpg" },
    { id: "m2", name: "볶음밥", price: 3000, note: "1인분", except: [], popular: undefined, sold: undefined, photo: undefined },
  ]);
  // 가게가 정한 문구만 남기고, 비어 있는 이름은 넣지 않아 업종의 이름이 그대로 쓰인다
  assert.deepEqual(entry.business.labels, { slot: "교감존·좌석" });
  assert.equal(entry.business.notice, "낮잠 시간에는 예약을 받지 않습니다.");
  assert.deepEqual(entry.business.agree, ["입실 전 손 소독"]);
  assert.equal(entry.business.site, "90분 동안 자리 유지");
  assert.deepEqual(entry.business.asks, ["안쪽 자리", "조용히 식사"]);
  assert.equal(entry.reviews[0].createdAt, Date.UTC(2026, 10, 28));
  // 예시 리뷰는 쓴 계정과 사진이 없고, 계정으로 쓴 리뷰는 둘 다 남는다
  assert.equal(entry.reviews[0].userId, undefined);
  assert.equal(entry.reviews[0].photos, undefined);
  assert.equal(entry.reviews[1].userId, "u-1");
  assert.deepEqual(entry.reviews[1].photos, ["review/u-1/a.jpg"]);
  // 예시에 없는 가게는 모든 자리가 비어 있고 방문이 없다
  assert.ok(entry.ops.slots.every((s) => s.status === "available"));
  assert.deepEqual(entry.ops.visits, []);
});

test("id가 같은 예시 가게의 자리 상태와 방문을 얹는다", () => {
  const demo = sampleOps(1_000_000_000);
  const [entry] = toEntries([row("22bunsik")], [{ business: { id: "22bunsik" } as never, ops: demo }]);
  assert.equal(entry.business.image, undefined);
  assert.deepEqual(entry.business.labels, {});
  assert.equal(entry.business.notice, undefined);
  assert.equal(entry.business.agree, undefined);
  // 현장 기준과 요청 칩이 비어 있으면 넣지 않는다
  assert.equal(entry.business.site, undefined);
  assert.equal(entry.business.asks, undefined);
  assert.equal(entry.ops.slots[0].status, "occupied");
  assert.equal(entry.ops.slots[1].status, "available");
  assert.equal(entry.ops.slots[1].note, "창가");
  assert.equal(entry.ops.visits, demo.visits);
});

test("사장님이 고친 예약 문구를 다듬고, 너무 길거나 겹치면 이유를 돌려준다", () => {
  const ok = { slot: " 교감존 ", menu: "", notice: "  ", agree: ["손 소독", " ", "안전한 교감 "] };
  // 빈 칸은 null(업종 기본 문구), 빈 약속 줄은 빠진다
  assert.deepEqual(cleanTexts(ok), { slot_label: "교감존", menu_label: null, schedule_notice: null, agree_items: ["손 소독", "안전한 교감"] });
  assert.deepEqual(toTexts(cleanTexts(ok) as TextColumns), { labels: { slot: "교감존" }, notice: undefined, agree: ["손 소독", "안전한 교감"] });
  assert.equal(typeof cleanTexts({ ...ok, slot: "가".repeat(21) }), "string");
  assert.equal(typeof cleanTexts({ ...ok, notice: "가".repeat(201) }), "string");
  assert.equal(typeof cleanTexts({ ...ok, agree: ["a", "b", "c", "d"] }), "string");
  assert.equal(typeof cleanTexts({ ...ok, agree: ["가".repeat(81)] }), "string");
  assert.equal(typeof cleanTexts({ ...ok, agree: ["손 소독", "손 소독 "] }), "string");
});

import assert from "node:assert/strict";
import { test } from "node:test";
import { toEntries, type BusinessRow } from "./catalog.ts";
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
  slots: [
    { id: "s1", name: "A-1", capacity: 2, note: null, layout: { x: 0, y: 0, w: 10, h: 10 } },
    { id: "s9", name: "새 자리", capacity: 4, note: "창가", layout: { x: 20, y: 0, w: 10, h: 10 } },
  ],
  menu_items: [{ id: "m1", name: "닭갈비", price: 13000, note: null, except_slots: [], popular: true, sold: 182 }],
  reviews: [{ id: "r1", name: "민희", rating: 5, text: "좋아요", created_at: "2026-11-28T00:00:00+00:00" }],
});

test("DB에서 읽은 가게를 화면이 쓰는 모양으로 바꾼다", () => {
  const [entry] = toEntries([row("new")], []);
  assert.deepEqual(entry.business.hours, { open: 11, close: 21 });
  assert.deepEqual(entry.business.image, { src: "/images/a.jpg", credit: "example.com" });
  assert.deepEqual(entry.business.menu, [{ id: "m1", name: "닭갈비", price: 13000, note: undefined, except: [], popular: true, sold: 182 }]);
  assert.equal(entry.reviews[0].createdAt, Date.UTC(2026, 10, 28));
  // 예시에 없는 가게는 모든 자리가 비어 있고 방문이 없다
  assert.ok(entry.ops.slots.every((s) => s.status === "available"));
  assert.deepEqual(entry.ops.visits, []);
});

test("id가 같은 예시 가게의 자리 상태와 방문을 얹는다", () => {
  const demo = sampleOps(1_000_000_000);
  const [entry] = toEntries([row("22bunsik")], [{ business: { id: "22bunsik" } as never, ops: demo }]);
  assert.equal(entry.business.image, undefined);
  assert.equal(entry.ops.slots[0].status, "occupied");
  assert.equal(entry.ops.slots[1].status, "available");
  assert.equal(entry.ops.slots[1].note, "창가");
  assert.equal(entry.ops.visits, demo.visits);
});

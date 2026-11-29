import assert from "node:assert/strict";
import { test } from "node:test";
import { canDo, findMenu, sortReviews, whoCan, type MenuItem } from "./business.ts";
import * as rules from "./business.ts";

const cut: MenuItem = { id: "cut", name: "컷", price: 30000 };
const perm: MenuItem = { id: "perm", name: "펌", price: 120000, except: ["staff"] };
const nail: MenuItem = { id: "nail", name: "젤네일", price: 50000, except: ["owner", "chief"] };
const people = ["owner", "chief", "staff"];

test("시술: 따로 빼 두지 않았으면 누구나 한다", () => {
  assert.equal(canDo(cut, "staff"), true);
  assert.equal(canDo(perm, "staff"), false);
  assert.deepEqual(whoCan([], people), people);
});

test("시술: 고른 것을 모두 하는 사람만 예약을 맡는다", () => {
  assert.deepEqual(whoCan([cut, perm], people), ["owner", "chief"]);
  assert.deepEqual(whoCan([nail], people), ["staff"]);
  // 펌과 젤네일을 함께 하는 사람은 없다
  assert.deepEqual(whoCan([perm, nail], people), []);
});

test("메뉴 찾기: 이름이나 설명에 찾는 말이 들어 있는 것만 남긴다", () => {
  const menu = [
    { id: "m1", name: "닭갈비", price: 13000, note: "1인분" },
    { id: "m2", name: "Cola", price: 2000 },
  ];
  assert.deepEqual(findMenu(menu, "  "), menu);
  assert.deepEqual(findMenu(menu, "갈비").map((m) => m.id), ["m1"]);
  assert.deepEqual(findMenu(menu, "1인분").map((m) => m.id), ["m1"]);
  assert.deepEqual(findMenu(menu, "cola").map((m) => m.id), ["m2"]);
  assert.deepEqual(findMenu(menu, "막국수"), []);
});

test("리뷰 정렬: 최신, 오래된 순, 별점 높은 순, 낮은 순. 별점이 같으면 최근 것이 먼저", () => {
  const rv = (id: string, rating: number, createdAt: number) => ({ id, name: "", rating, text: "", createdAt });
  const reviews = [rv("a", 5, 1), rv("b", 3, 3), rv("c", 5, 2)];
  const ids = (by: Parameters<typeof sortReviews>[1]) => sortReviews(reviews, by).map((r) => r.id).join("");
  assert.equal(ids("new"), "bca");
  assert.equal(ids("old"), "acb");
  assert.equal(ids("high"), "cab");
  assert.equal(ids("low"), "bca");
  assert.equal(reviews[0].id, "a");
});

test("카테고리: 업종 하나는 카테고리 하나에만 들고, 업종이 든 카테고리는 지우지 못한다", () => {
  const { addCategory, moveKind, removeCategory, renameCategory, DEFAULT_CATEGORIES, KINDS } = rules;
  // 처음에는 모든 업종이 꼭 한 카테고리에 들어 있고, 음식점과 카페는 F&B로 묶여 있다
  const all = DEFAULT_CATEGORIES.flatMap((c) => c.kinds);
  assert.deepEqual([...all].sort(), Object.keys(KINDS).sort());
  assert.deepEqual(DEFAULT_CATEGORIES.find((c) => c.id === "fnb")!.kinds, ["restaurant", "cafe"]);

  let list = addCategory(DEFAULT_CATEGORIES, "pet", " 반려동물 ") as rules.Category[];
  assert.equal(list.at(-1)!.name, "반려동물");
  assert.equal(typeof addCategory(list, "x", "반려동물"), "string");
  assert.equal(typeof addCategory(list, "x", "  "), "string");

  list = moveKind(list, "cafe", "pet") as rules.Category[];
  assert.deepEqual(list.find((c) => c.id === "fnb")!.kinds, ["restaurant"]);
  assert.deepEqual(list.find((c) => c.id === "pet")!.kinds, ["cafe"]);
  assert.equal(list.flatMap((c) => c.kinds).length, all.length);
  assert.equal(typeof moveKind(list, "cafe", "없는 곳"), "string");

  assert.equal(typeof removeCategory(list, "pet"), "string");
  list = moveKind(list, "cafe", "fnb") as rules.Category[];
  list = removeCategory(list, "pet") as rules.Category[];
  assert.ok(!list.some((c) => c.id === "pet"));

  assert.equal(typeof renameCategory(list, "fnb", "미용실"), "string");
  assert.equal((renameCategory(list, "fnb", "먹거리") as rules.Category[])[0].name, "먹거리");
  // 같은 이름으로 다시 저장하는 것은 된다
  assert.equal(typeof renameCategory(list, "fnb", "F&B"), "object");
});

test("배너 주소: 비우거나, 앱 안의 경로나 https 주소만 받는다", () => {
  const { checkLink } = rules;
  for (const ok of ["", "  ", "/store/parrot", "/category/fnb?q=카페", "https://example.com/event"]) assert.equal(checkLink(ok), null, ok);
  for (const bad of ["store/parrot", "//evil.example", "http://example.com", "javascript:alert(1)", "/a b", "https://"]) assert.equal(typeof checkLink(bad), "string", bad);
});

test("소분류 추가: 바탕이 되는 업종의 예약 방식과 용어를 물려받고, 그 카테고리에 들어간다", () => {
  const { addKind, baseKind, DEFAULT_CATEGORIES, KINDS } = rules;
  try {
    const list = addKind(DEFAULT_CATEGORIES, "bakery", " 베이커리 ", "cafe", "fnb") as rules.Category[];
    assert.deepEqual(list.find((c) => c.id === "fnb")!.kinds, ["restaurant", "cafe", "bakery"]);
    assert.equal(KINDS.bakery.name, "베이커리");
    assert.equal(KINDS.bakery.booking, KINDS.cafe.booking);
    assert.equal(KINDS.bakery.labels, KINDS.cafe.labels);
    assert.equal(baseKind("bakery"), "cafe");
    assert.equal(baseKind("cafe"), "cafe");
    // 더한 업종을 바탕으로 또 더해도 처음의 업종을 가리킨다
    addKind(list, "bagel", "베이글", "bakery", "fnb");
    assert.equal(baseKind("bagel"), "cafe");
    assert.equal(typeof addKind(list, "x", "베이커리", "cafe", "fnb"), "string");
    assert.equal(typeof addKind(list, "x", " ", "cafe", "fnb"), "string");
    assert.equal(typeof addKind(list, "x", "떡집", "없는 업종", "fnb"), "string");
    assert.equal(typeof addKind(list, "x", "떡집", "cafe", "없는 카테고리"), "string");
    assert.equal(KINDS.x, undefined);
  } finally {
    // 다른 테스트가 처음의 업종 표를 보도록 되돌린다
    delete KINDS.bakery;
    delete KINDS.bagel;
  }
});

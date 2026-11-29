import assert from "node:assert/strict";
import { test } from "node:test";
import { canDo, whoCan, type MenuItem } from "./business.ts";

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

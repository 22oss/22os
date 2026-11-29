import assert from "node:assert/strict";
import { test } from "node:test";
import { checkBanner, checkLink, EMPTY_BANNER, moveBanner, removeBanner, saveBanner, toggleBanner, type BannerDraft, type TopBanner } from "./banner.ts";

const draft = (over: Partial<BannerDraft> = {}): BannerDraft => ({ ...EMPTY_BANNER, name: "연말 이벤트", src: "/images/a.jpg", alt: "연말 이벤트 안내", ...over });

test("배너 주소: 앱 안의 경로나 https 주소만 받는다", () => {
  for (const ok of ["/store/parrot", "/category/fnb?q=카페", " https://example.com/event "]) assert.equal(checkLink(ok), null, ok);
  for (const bad of ["", "store/parrot", "//evil.example", "http://example.com", "javascript:alert(1)", "/a b", "https://"]) assert.equal(typeof checkLink(bad), "string", bad);
});

test("배너 저장 전 확인: 이름, 이미지, 설명, 바탕색, 눌렀을 때의 내용", () => {
  assert.equal(checkBanner(draft()), null);
  assert.equal(typeof checkBanner(draft({ name: " " })), "string");
  assert.equal(typeof checkBanner(draft({ src: "images/a.jpg" })), "string");
  assert.equal(typeof checkBanner(draft({ alt: "" })), "string");
  assert.equal(typeof checkBanner(draft({ bg: "red" })), "string");
  assert.equal(typeof checkBanner(draft({ action: { type: "link", href: "parrot" } })), "string");
  assert.equal(checkBanner(draft({ action: { type: "link", href: "/store/parrot" } })), null);
  assert.equal(typeof checkBanner(draft({ action: { type: "detail", title: "", body: "내용" } })), "string");
  assert.equal(typeof checkBanner(draft({ action: { type: "detail", title: "제목", body: " " } })), "string");
  assert.equal(checkBanner(draft({ action: { type: "detail", title: "제목", body: "내용" } })), null);
  assert.equal(typeof checkBanner(draft({ action: { type: "detail", title: "제목", body: "내용", button: { label: "", href: "/" } } })), "string");
  assert.equal(typeof checkBanner(draft({ action: { type: "detail", title: "제목", body: "내용", button: { label: "예약", href: "x" } } })), "string");
});

test("배너 더하기, 고치기, 옮기기, 숨기기, 지우기", () => {
  let list = saveBanner([], null, draft({ name: " A ", credit: "  " }), "a") as TopBanner[];
  list = saveBanner(list, null, draft({ name: "B" }), "b") as TopBanner[];
  list = saveBanner(list, null, draft({ name: "C" }), "c") as TopBanner[];
  assert.deepEqual(list.map((b) => b.name), ["A", "B", "C"]);
  // 빈 출처는 없는 것으로 둔다
  assert.equal(list[0].credit, undefined);
  assert.equal(typeof saveBanner(list, null, draft({ name: "" }), "d"), "string");
  assert.equal(typeof saveBanner(list, "없는 배너", draft(), "d"), "string");

  list = saveBanner(list, "b", draft({ name: "B2", action: { type: "link", href: " /store/parrot " } }), "") as TopBanner[];
  assert.deepEqual(list[1], { id: "b", name: "B2", src: "/images/a.jpg", alt: "연말 이벤트 안내", bg: "#ffffff", fit: "contain", credit: undefined, hidden: undefined, action: { type: "link", href: "/store/parrot" } });

  assert.deepEqual(moveBanner(list, "c", -1).map((b) => b.id), ["a", "c", "b"]);
  assert.deepEqual(moveBanner(list, "a", 1).map((b) => b.id), ["b", "a", "c"]);
  // 끝에서는 그대로
  assert.equal(moveBanner(list, "a", -1), list);
  assert.equal(moveBanner(list, "c", 1), list);

  list = toggleBanner(list, "a");
  assert.equal(list[0].hidden, true);
  assert.equal(toggleBanner(list, "a")[0].hidden, undefined);
  assert.deepEqual(removeBanner(list, "b").map((b) => b.id), ["a", "c"]);
});

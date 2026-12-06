import assert from "node:assert/strict";
import { test } from "node:test";
import { checkPhotoFile, checkPhotoPick, fitSize, PHOTO, photoPath } from "./photo.ts";

test("사진 고르기: 장수를 넘거나 사진이 아닌 파일이 섞이면 이유를 알려 준다", () => {
  const jpg = { type: "image/jpeg" };
  assert.equal(checkPhotoPick([], 3), null);
  assert.equal(checkPhotoPick([jpg, { type: "image/heic" }], 3), null);
  assert.equal(checkPhotoPick([jpg, jpg, jpg, jpg], 3), "사진은 3장까지 올릴 수 있습니다.");
  assert.equal(checkPhotoPick([jpg, { type: "application/pdf" }], 3), "사진 파일만 올릴 수 있습니다.");
});

test("사진 파일: 저장소가 받는 형식과 크기만 올린다", () => {
  assert.equal(checkPhotoFile({ type: "image/jpeg", size: 300_000 }), null);
  assert.match(checkPhotoFile({ type: "image/heic", size: 300_000 }) ?? "", /형식/);
  assert.match(checkPhotoFile({ type: "image/png", size: PHOTO.maxBytes + 1 }) ?? "", /너무 큽니다/);
});

test("사진 크기: 긴 쪽을 기준으로 비율대로 줄이고, 작은 사진은 그대로 둔다", () => {
  assert.deepEqual(fitSize(4032, 3024, 1280), { width: 1280, height: 960 });
  assert.deepEqual(fitSize(3024, 4032, 1280), { width: 960, height: 1280 });
  assert.deepEqual(fitSize(800, 600, 1280), { width: 800, height: 600 });
});

test("사진 경로: 종류/폴더/id.확장자이고, 모르는 형식은 jpg로 둔다", () => {
  assert.equal(photoPath("menu", "22bunsik", "a1", "image/png"), "menu/22bunsik/a1.png");
  assert.equal(photoPath("review", "u-1", "b2", "image/jpeg"), "review/u-1/b2.jpg");
  assert.equal(photoPath("review", "u-1", "b2", "image/gif"), "review/u-1/b2.jpg");
});

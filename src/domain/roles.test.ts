import assert from "node:assert/strict";
import { test } from "node:test";
import { accountName, canEnterAdmin, canManage, canManagePlatform, checkAnnouncement, sessionOf, toMembers, toRoleChanges, type Session } from "./roles.ts";

const admin: Session = { role: "super", name: "운영자", businessIds: [] };
const owner: Session = { role: "owner", name: "사장님", businessIds: ["ongi"] };
const member: Session = { role: "member", name: "손님", businessIds: [] };

test("총관리자는 모든 업체와 플랫폼을, 사업주는 자기 업체만, 일반회원은 아무것도 관리하지 못한다", () => {
  assert.equal(canEnterAdmin(admin), true);
  assert.equal(canManagePlatform(admin), true);
  assert.equal(canManage(admin, "ongi"), true);
  assert.equal(canManage(admin, "22bunsik"), true);

  assert.equal(canEnterAdmin(owner), true);
  assert.equal(canManagePlatform(owner), false);
  assert.equal(canManage(owner, "ongi"), true);
  assert.equal(canManage(owner, "22bunsik"), false);

  for (const nobody of [member, null]) {
    assert.equal(canEnterAdmin(nobody), false);
    assert.equal(canManagePlatform(nobody), false);
    assert.equal(canManage(nobody, "ongi"), false);
  }
  // 일반회원이 업체 ID를 갖고 있다고 해도 권한이 생기지 않는다
  assert.equal(canManage({ ...member, businessIds: ["ongi"] }, "ongi"), false);
});

test("계정 이름: 로그인 방법이 준 이름을 쓰고, 없으면 이메일 앞부분, 그것도 없으면 손님", () => {
  assert.equal(accountName({ name: " 김하늘 " }), "김하늘");
  assert.equal(accountName({ full_name: "Haneul Kim" }), "Haneul Kim");
  assert.equal(accountName({ nickname: "하늘" }, "sky@example.com"), "하늘");
  assert.equal(accountName({ name: "  " }, "sky@example.com"), "sky");
  assert.equal(accountName({ name: 42 }), "손님");
});

test("공지: 제목과 내용이 모두 있어야 올릴 수 있다", () => {
  assert.equal(checkAnnouncement("휴무 안내", "12월 1일은 쉽니다."), null);
  assert.equal(typeof checkAnnouncement(" ", "내용"), "string");
  assert.equal(typeof checkAnnouncement("제목", "  "), "string");
});

test("계정 권한: DB의 줄을 권한으로 바꾼다. 총관리자는 모든 업체, 사업주는 적힌 업체만, 모르는 값은 권한 없음", () => {
  assert.deepEqual(sessionOf({ role: "super", business_ids: ["ongi"] }, "운영자"), { role: "super", name: "운영자", businessIds: [], account: true });
  const owner = sessionOf({ role: "owner", business_ids: ["ongi", 3] }, "사장님")!;
  assert.deepEqual(owner.businessIds, ["ongi"]);
  assert.equal(canManage(owner, "ongi"), true);
  assert.equal(canManage(owner, "22bunsik"), false);
  assert.equal(sessionOf(null, "손님"), null);
  assert.equal(sessionOf({ role: "admin" }, "손님"), null);
  assert.equal(sessionOf({ role: "member" }, "손님"), null);
});

test("가입 계정 명단: 권한이 없는 계정은 손님이고, 맡은 가게는 사업주에게만 남는다", () => {
  const list = toMembers([
    { id: "a", name: " 가 ", email: "a@example.com", joined_at: "2026-11-29T12:58:00Z", role: "super", business_ids: ["x"] },
    { id: "b", name: "", email: "b@example.com", joined_at: "2026-11-29T13:31:00Z", role: "owner", business_ids: ["x", 3] },
    { id: "c", name: "다", email: null, joined_at: null, role: null, business_ids: null },
    { name: "id 없음" },
    null,
  ]);
  assert.deepEqual(
    list.map((m) => [m.id, m.name, m.role, m.businessIds]),
    [
      ["a", "가", "super", []],
      ["b", "이름 없음", "owner", ["x"]],
      ["c", "다", "member", []],
    ],
  );
  assert.equal(list[0].joinedAt, Date.parse("2026-11-29T12:58:00Z"));
  assert.equal(list[2].email, "");
  assert.deepEqual(toMembers(null), []);
});

test("권한 변경 이력: 바꾼 사람이 없으면 null이고, 모양이 맞지 않는 줄은 버린다", () => {
  const list = toRoleChanges([
    { id: 2, changed_at: "2026-11-29T14:49:00Z", actor_name: "가", target_name: "나", target_email: "b@example.com", old_role: "member", new_role: "owner", old_business_ids: [], new_business_ids: ["x", "y"] },
    { id: 1, changed_at: "2026-11-29T12:58:00Z", actor_name: null, target_name: "가", target_email: "a@example.com", old_role: "member", new_role: "super", old_business_ids: [], new_business_ids: [] },
    { id: "3" },
    null,
  ]);
  assert.deepEqual(
    list.map((c) => [c.id, c.actor, c.name, c.from, c.to, c.toIds]),
    [
      [2, "가", "나", "member", "owner", ["x", "y"]],
      [1, null, "가", "member", "super", []],
    ],
  );
  assert.equal(list[0].at, Date.parse("2026-11-29T14:49:00Z"));
  assert.deepEqual(toRoleChanges(undefined), []);
});

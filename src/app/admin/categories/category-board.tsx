"use client";

import { KINDS } from "@/domain/business";
import { canManagePlatform } from "@/domain/roles";
import { BackLink, NoAccess } from "@/ui/admin-gate";
import * as cls from "@/ui/classes";
import { addCategory, addKind, moveKind, removeCategory, renameCategory, usePlatform } from "@/ui/store";

/** 총관리자가 손님 화면의 카테고리를 관리한다: 이름을 정하고, 업종을 어느 카테고리에 넣을지 고른다. */
export function CategoryBoard() {
  const { categories, entries, session } = usePlatform();
  if (!canManagePlatform(session)) return <NoAccess signedIn={session !== null} />;

  return (
    <div className="flex flex-col gap-4">
      <BackLink />
      <section className={`${cls.card} flex flex-col gap-1`}>
        <h1 className="text-lg font-bold">업종 카테고리</h1>
        <p className="text-sm text-muted">
손님이 첫 화면과 둘러보기에서 고르는 카테고리(대분류)와 그 안의 업종(소분류)입니다. 업종 하나는 카테고리 하나에만 들어갑니다. 업종이 없는 카테고리는 손님 화면에 나오지 않습니다.
        </p>
      </section>

      <ul className="grid gap-3 tablet:grid-cols-2">
        {categories.map((c) => (
          <li key={c.id} className={`${cls.card} flex flex-col gap-3`}>
            <form
              className="flex items-end gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                renameCategory(c.id, String(new FormData(e.currentTarget).get("name") ?? ""));
              }}
            >
              <label className="flex min-w-0 flex-1 flex-col gap-1 text-sm">
                <span className="text-muted">카테고리 이름</span>
                {/* 이름을 바꾸면 칸도 새 이름으로 다시 그린다 */}
                <input key={c.name} name="name" defaultValue={c.name} required maxLength={12} className={cls.field} />
              </label>
              <button type="submit" className={cls.plain}>
                이름 바꾸기
              </button>
            </form>

            {c.kinds.length === 0 ? (
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm text-muted">들어 있는 업종이 없습니다.</p>
                <button type="button" className={cls.danger} onClick={() => removeCategory(c.id)}>
                  카테고리 지우기
                </button>
              </div>
            ) : (
              <ul className="divide-y divide-line rounded-xl border border-line">
                {c.kinds.map((kind) => (
                  <li key={kind} className="flex items-center justify-between gap-3 py-1.5 pl-3 pr-1.5">
                    <span className="min-w-0 text-sm">
                      <span className="font-semibold">{KINDS[kind].name}</span>
                      <span className="ml-2 text-muted">업체 {entries?.filter((e) => e.business.kind === kind).length ?? 0}곳</span>
                    </span>
                    <select aria-label={`${KINDS[kind].name} 업종을 옮길 카테고리`} value={c.id} onChange={(e) => moveKind(kind, e.target.value)} className={`${cls.field} w-auto`}>
                      {categories.map((to) => (
                        <option key={to.id} value={to.id}>
                          {to.name}
                        </option>
                      ))}
                    </select>
                  </li>
                ))}
              </ul>
            )}
            {/* 소분류 추가: 예약 방식과 용어는 바탕이 되는 업종에서 물려받는다 */}
            <form
              className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] items-end gap-2 border-t border-line pt-3"
              onSubmit={(e) => {
                e.preventDefault();
                const form = e.currentTarget;
                const f = new FormData(form);
                if (addKind(c.id, String(f.get("name") ?? ""), String(f.get("base") ?? ""))) form.reset();
              }}
            >
              <label className="flex min-w-0 flex-col gap-1 text-sm">
                <span className="text-muted">소분류(업종) 추가</span>
                <input name="name" required maxLength={12} placeholder="예: 베이커리" className={cls.field} />
              </label>
              <label className="flex min-w-0 flex-col gap-1 text-sm">
                <span className="text-muted">예약 방식을 따올 업종</span>
                <select name="base" defaultValue={c.kinds[0] ?? "other"} className={cls.field}>
                  {Object.entries(KINDS)
                    .filter(([, k]) => !k.base)
                    .map(([id, k]) => (
                      <option key={id} value={id}>
                        {k.name} ({k.booking === "person" ? "사람을 고름" : "자리를 고름"})
                      </option>
                    ))}
                </select>
              </label>
              <button type="submit" className={cls.plain}>
                추가
              </button>
            </form>
          </li>
        ))}
      </ul>

      <form
        className={`${cls.card} flex flex-wrap items-end gap-3`}
        onSubmit={(e) => {
          e.preventDefault();
          const form = e.currentTarget;
          if (addCategory(String(new FormData(form).get("name") ?? ""))) form.reset();
        }}
      >
        <label className="flex min-w-0 flex-1 flex-col gap-1 text-sm">
          <span className="text-muted">새 카테고리(대분류) 이름</span>
          <input name="name" required maxLength={12} placeholder="예: 반려동물" className={cls.field} />
        </label>
        <button type="submit" className={cls.primary}>
          카테고리 추가
        </button>
      </form>
    </div>
  );
}

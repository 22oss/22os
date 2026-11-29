"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { KINDS, type BusinessKind } from "@/domain/business";
import { canEnterAdmin, canManage, canManagePlatform } from "@/domain/roles";
import { NoAccess } from "@/ui/admin-gate";
import * as cls from "@/ui/classes";
import { addBusiness, usePlatform } from "@/ui/store";

/** 플랫폼 첫 화면: 22OS에 올라와 있는 업체들과 업체 추가 */
export function PlatformHome() {
  const { entries: all, session } = usePlatform();
  const router = useRouter();
  if (!canEnterAdmin(session)) return <NoAccess signedIn={session !== null} />;
  const entries = all?.filter((e) => canManage(session, e.business.id)) ?? null;

  return (
    <div className="flex flex-col gap-4">
      <section className={`${cls.card} flex flex-col gap-1`}>
        <h1 className="text-lg font-bold">업체</h1>
        <p className="text-sm text-muted">
          22OS에 올라와 있는 업체입니다. 업체마다 같은 운영 화면을 쓰고, 업종에 따라 용어만 바뀝니다. 여기서 추가한 업체는 손님 화면에도 바로 나옵니다.
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          {canManagePlatform(session) && (
            <>
              <Link href="/admin/members" className={`${cls.plain} inline-flex items-center`}>
                가맹주·계정 관리
              </Link>
              <Link href="/admin/stats" className={`${cls.plain} inline-flex items-center`}>
                전체 통계
              </Link>
              <Link href="/admin/categories" className={`${cls.plain} inline-flex items-center`}>
                업종 카테고리 관리
              </Link>
              <Link href="/admin/banners" className={`${cls.plain} inline-flex items-center`}>
                배너 관리
              </Link>
            </>
          )}
          <Link href="/admin/notices" className={`${cls.plain} inline-flex items-center`}>
            공지사항
          </Link>
          <Link href="/admin/images" className={`${cls.plain} inline-flex items-center`}>
            이미지 사이즈 가이드
          </Link>
        </div>
      </section>

      {!entries ? (
        <p className={`${cls.card} p-8 text-center text-sm text-muted`}>업체 목록을 불러오는 중입니다.</p>
      ) : (
        <ul className="grid gap-3 tablet:grid-cols-2 desktop:grid-cols-3">
          {entries.map(({ business, ops }) => {
            const { labels, name: kind } = KINDS[business.kind];
            const open = ops.requests.filter((r) => r.status === "received" || r.status === "in_progress").length;
            return (
              <li key={business.id}>
                <Link href={`/admin/${business.id}`} className={`${cls.card} flex h-full flex-col gap-3 hover:border-brand`}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold">{business.name}</span>
                    <span className="shrink-0 rounded-full bg-brand-soft px-2.5 py-0.5 text-xs font-semibold text-brand">{kind}</span>
                  </div>
                  <dl className="grid grid-cols-3 gap-2 text-center text-xs text-muted">
                    <div className="rounded-xl bg-canvas p-2">
                      <dt>{labels.slot}</dt>
                      <dd className="text-base font-bold text-ink tabular-nums">
                        {ops.slots.filter((s) => s.status === "occupied").length}/{ops.slots.length}
                      </dd>
                    </div>
                    <div className="rounded-xl bg-canvas p-2">
                      <dt>방문 예정</dt>
                      <dd className="text-base font-bold text-ink tabular-nums">
                        {ops.visits.filter((v) => v.status === "expected" || v.status === "late").length}
                      </dd>
                    </div>
                    <div className="rounded-xl bg-canvas p-2">
                      <dt>{labels.request}</dt>
                      <dd className="text-base font-bold text-ink tabular-nums">{open}</dd>
                    </div>
                  </dl>
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      {canManagePlatform(session) && (
        <form
          className={`${cls.card} grid gap-3 tablet:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_auto] tablet:items-end`}
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            const text = (k: string) => String(f.get(k) ?? "");
            const id = addBusiness(text("name"), text("kind") as BusinessKind, text("area"), text("intro"));
            if (id) router.push(`/admin/${id}/slots`);
          }}
        >
          <h2 className="text-sm font-bold tablet:col-span-3">업체 추가</h2>
          <label className="flex flex-col gap-1 text-sm">
            <span className="text-muted">업체 이름</span>
            <input name="name" required maxLength={40} placeholder="예: 22헤어 망원점" className={cls.field} />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            <span className="text-muted">업종</span>
            <select name="kind" defaultValue="restaurant" className={cls.field}>
              {Object.entries(KINDS).map(([key, k]) => (
                <option key={key} value={key}>
                  {k.name}
                </option>
              ))}
            </select>
          </label>
          <button type="submit" className={cls.primary}>
            추가
          </button>
          <label className="flex flex-col gap-1 text-sm">
            <span className="text-muted">손님에게 보이는 한 줄 소개 (선택)</span>
            <input name="intro" maxLength={60} placeholder="예: 상담을 길게 하는 컷과 펌" className={cls.field} />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            <span className="text-muted">지역 (선택)</span>
            <input name="area" maxLength={12} placeholder="예: 망원" className={cls.field} />
          </label>
        </form>
      )}
    </div>
  );
}

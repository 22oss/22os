"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { KINDS, type BusinessKind } from "@/domain/business";
import { canEnterAdmin, canManage, canManagePlatform } from "@/domain/roles";
import { platformStats } from "@/domain/summary";
import { NoAccess } from "@/ui/admin-gate";
import * as cls from "@/ui/classes";
import { Icon } from "@/ui/icons";
import { addBusiness, usePlatform } from "@/ui/store";
import { Tile } from "@/ui/tile";

type MenuItem = { href: string; label: string; note: string; all?: true };
// 총관리자가 하는 일을 종류별로 묶는다. all이 붙은 것은 사업주에게도 보인다.
const MENU: { title: string; items: MenuItem[] }[] = [
  { title: "현황", items: [{ href: "/admin/stats", label: "전체 통계", note: "모든 업체의 예약, 방문, 리뷰, 판매" }] },
  {
    title: "계정과 권한",
    items: [
      { href: "/admin/members", label: "가맹주·계정 관리", note: "사업주와 총관리자 권한을 주고 빼기" },
      { href: "/admin/logs", label: "권한 변경 이력", note: "누가 언제 누구의 권한을 바꿨는지" },
    ],
  },
  {
    title: "손님 화면",
    items: [
      { href: "/admin/categories", label: "업종 카테고리", note: "첫 화면과 둘러보기의 분류" },
      { href: "/admin/banners", label: "배너 관리", note: "첫 화면 맨 위의 이벤트 배너" },
    ],
  },
  {
    title: "사업주 안내",
    items: [
      { href: "/admin/notices", label: "공지사항", note: "사업주에게 알리는 내용", all: true },
      { href: "/admin/images", label: "이미지 사이즈 가이드", note: "사진을 올릴 때 맞출 크기", all: true },
    ],
  },
];

/** 관리자 홈: 총관리자에게는 관리 메뉴와 모든 업체, 사업주에게는 자기 업체 */
export function PlatformHome() {
  const { entries: all, session, now } = usePlatform();
  const router = useRouter();
  if (!canEnterAdmin(session)) return <NoAccess signedIn={session !== null} />;
  const isSuper = canManagePlatform(session);
  const entries = all?.filter((e) => canManage(session, e.business.id)) ?? null;
  const total = isSuper && all ? platformStats(all, now).total : null;
  const menu = MENU.map((g) => ({ ...g, items: g.items.filter((i) => isSuper || i.all) })).filter((g) => g.items.length > 0);

  return (
    <div className="flex flex-col gap-4">
      <section className={`${cls.card} flex flex-col gap-1`}>
        <h1 className="text-lg font-bold">{isSuper ? "플랫폼 관리" : "내 업체"}</h1>
        <p className="text-sm text-muted">
          {isSuper
            ? "22OS 전체를 관리하는 화면입니다. 관리 메뉴에서 할 일을 고르거나, 업체를 눌러 그 업체의 운영 화면으로 들어갑니다."
            : "맡고 있는 업체입니다. 업체를 누르면 운영 화면으로 들어갑니다."}
        </p>
      </section>

      {total && (
        <dl className="grid grid-cols-2 gap-3 desktop:grid-cols-4">
          <Tile label="업체" value={`${total.stores}곳`} />
          <Tile label="오늘 예약" value={`${total.todayReserved}건`} sub={`${total.todayPeople}명`} />
          <Tile label="오늘 방문" value={`${total.todayCame}건`} />
          <Tile label="앞으로 7일 예약" value={`${total.weekReserved}건`} sub={`${total.weekPeople}명`} />
        </dl>
      )}

      <div className="grid gap-4 desktop:grid-cols-[19rem_minmax(0,1fr)] desktop:items-start">
        {/* 사업주는 자기 업체가 먼저다. 휴대폰에서는 업체 아래로 내린다. */}
        <nav aria-label="관리 메뉴" className={`grid gap-3 tablet:grid-cols-2 desktop:grid-cols-1 ${isSuper ? "" : "order-2 desktop:order-none"}`}>
          {menu.map((group) => (
            <section key={group.title} className="rounded-2xl border border-line bg-surface p-2">
              <h2 className="px-3 pb-1 pt-2 text-sm font-bold text-muted">{group.title}</h2>
              <ul>
                {group.items.map((item) => (
                  <li key={item.href}>
                    <Link href={item.href} className="flex min-h-14 items-center gap-3 rounded-xl px-3 py-2 hover:bg-canvas">
                      <span className="min-w-0 flex-1">
                        <span className="block font-semibold">{item.label}</span>
                        <span className="block text-xs text-muted">{item.note}</span>
                      </span>
                      <Icon name="chevron" className="size-5 shrink-0 text-muted" />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </nav>

        <div className="flex min-w-0 flex-col gap-4">
          <h2 className="px-1 text-base font-bold">
            업체{entries && <span className="ml-1.5 font-semibold text-muted tabular-nums">{entries.length}곳</span>}
          </h2>
      {!entries ? (
        <p className={`${cls.card} p-8 text-center text-sm text-muted`}>업체 목록을 불러오는 중입니다.</p>
      ) : (
        <ul className="grid gap-3 tablet:grid-cols-2 min-[90rem]:grid-cols-3">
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
      </div>
    </div>
  );
}

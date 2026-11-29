"use client";

import Image from "next/image";
import { canManagePlatform } from "@/domain/roles";
import { BackLink, NoAccess } from "@/ui/admin-gate";
import * as cls from "@/ui/classes";
import { setBannerLink, usePlatform } from "@/ui/store";

/** 총관리자가 첫 화면 맨 위의 배너를 관리한다. 지금은 배너를 눌렀을 때 갈 주소를 정한다. */
export function BannerBoard() {
  const { topBanners, entries, categories, session } = usePlatform();
  if (!canManagePlatform(session)) return <NoAccess signedIn={session !== null} />;

  return (
    <div className="flex flex-col gap-4">
      <BackLink />
      <section className={`${cls.card} flex flex-col gap-1`}>
        <h1 className="text-lg font-bold">배너 관리</h1>
        <p className="text-sm text-muted">
          손님의 첫 화면 맨 위에 걸린 배너입니다. 배너마다 눌렀을 때 갈 주소를 정합니다. 주소를 비워 두면 이벤트 배너는 안내 창을 열고, 그 밖의 배너는 눌러도 아무 일이 없습니다.
        </p>
        <p className="text-sm text-muted">배너 이미지를 새로 올리거나 순서를 바꾸는 것, 팝업으로 띄우는 것은 아직 여기서 하지 못합니다.</p>
      </section>

      <ul className="grid gap-4 desktop:grid-cols-3">
        {topBanners.map((b, i) => (
          <li key={b.id} className={`${cls.card} flex flex-col gap-3`}>
            <div className={`relative aspect-[16/9] w-full overflow-hidden rounded-xl ${b.tone}`}>
              <Image src={b.src} alt={b.alt} fill sizes="(min-width: 68.75rem) 24rem, 100vw" className="object-contain" />
            </div>
            <div>
              <h2 className="font-bold">배너 {i + 1}</h2>
              <p className="text-sm text-muted">
                지금 누르면: <b className="text-ink">{b.link ? b.link : b.detail ? "이벤트 안내 창이 열림" : "아무 일 없음"}</b>
              </p>
            </div>
            <form
              className="flex flex-col gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                setBannerLink(b.id, String(new FormData(e.currentTarget).get("link") ?? ""));
              }}
            >
              <label className="flex flex-col gap-1 text-sm">
                <span className="text-muted">눌렀을 때 갈 주소</span>
                {/* 주소를 저장하면 칸도 저장된 값으로 다시 그린다 */}
                <input key={b.link ?? ""} name="link" defaultValue={b.link ?? ""} list="banner-links" maxLength={200} placeholder="/store/parrot 또는 https://…" className={cls.field} />
              </label>
              <div className="flex gap-2">
                <button type="submit" className={`${cls.primary} flex-1`}>
                  주소 저장
                </button>
                {b.link && (
                  <button type="button" className={cls.plain} onClick={() => setBannerLink(b.id, "")}>
                    주소 지우기
                  </button>
                )}
              </div>
            </form>
          </li>
        ))}
      </ul>

      {/* 주소 칸에서 고를 수 있는 앱 안의 화면들 */}
      <datalist id="banner-links">
        {(entries ?? []).map(({ business }) => (
          <option key={business.id} value={`/store/${business.id}`}>
            {business.name}
          </option>
        ))}
        {categories.map((c) => (
          <option key={c.id} value={`/category/${c.id}`}>
            {c.name} 둘러보기
          </option>
        ))}
        <option value="/category/all">전체 둘러보기</option>
      </datalist>
    </div>
  );
}

"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { KINDS, ratingOf, type BusinessKind } from "@/domain/business";
import { Icon, KIND_ICON } from "@/ui/icons";
import { CardGrid, Loading, TONE } from "@/ui/shop";
import { usePlatform } from "@/ui/store";

/** 손님용 첫 화면: 검색, 홍보 배너, 카테고리, 평점 높은 곳 */
export function Home() {
  const { entries, banners } = usePlatform();
  const router = useRouter();

  const top = [...(entries ?? [])]
    .filter((e) => e.reviews.length > 0)
    .sort((a, b) => ratingOf(b.reviews).avg - ratingOf(a.reviews).avg || b.reviews.length - a.reviews.length)
    .slice(0, 6);

  return (
    <>
      {/* 로고의 말풍선을 그대로 키운 첫 화면: 22OS가 먼저 말을 건다 */}
      <section className="relative mb-3 rounded-[2rem] bg-brand px-5 py-7 text-white after:absolute after:-bottom-4 after:left-9 after:h-5 after:w-8 after:bg-brand after:[clip-path:polygon(0_100%,22%_0,100%_0)] after:content-[''] tablet:px-9 tablet:py-10">
        <h1 className="text-[1.75rem] font-extrabold leading-[1.2] tracking-tight tablet:text-[2.5rem]">
          오늘은 어디를
          <br />
          예약할까요?
        </h1>
        <form
          role="search"
          className="mt-5 flex max-w-xl items-center gap-2 rounded-2xl bg-white p-1.5 pl-4 text-ink"
          onSubmit={(e) => {
            e.preventDefault();
            const q = String(new FormData(e.currentTarget).get("q") ?? "").trim();
            router.push(q ? `/category/all?q=${encodeURIComponent(q)}` : "/category/all");
          }}
        >
          <Icon name="search" className="size-5 shrink-0 text-muted" />
          <input
            name="q"
            type="search"
            aria-label="가게 찾기"
            placeholder="가게 이름, 지역, 메뉴"
            className="min-h-11 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-gray-400"
          />
          <button type="submit" className="min-h-11 shrink-0 rounded-xl bg-ink px-4 text-sm font-semibold text-white">
            찾기
          </button>
        </form>
      </section>

      {banners.length > 0 && entries && (
        <section aria-label="추천하는 곳">
          <ul className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 [scrollbar-width:none] tablet:-mx-6 tablet:px-6 desktop:mx-0 desktop:px-0">
            {banners.map((banner) => {
              const entry = entries.find((e) => e.business.id === banner.businessId);
              if (!entry) return null;
              return (
                <li key={banner.businessId} className="w-[82%] shrink-0 snap-start tablet:w-[46%] desktop:w-auto desktop:flex-1">
                  <Link
                    href={`/store/${entry.business.id}`}
                    className={`flex h-full min-h-36 flex-col justify-between gap-4 rounded-2xl p-5 ${TONE[entry.business.kind]}`}
                  >
                    <span>
                      <strong className="block text-lg font-extrabold leading-snug">{banner.title}</strong>
                      <span className="mt-1 block text-sm opacity-80">{banner.text}</span>
                    </span>
                    <span className="flex items-center justify-between gap-2 text-sm font-semibold">
                      {entry.business.name}
                      <span className="rounded-md bg-white/70 px-1.5 py-0.5 text-[11px] font-medium">추천</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section aria-labelledby="home-kinds" className="flex flex-col gap-3">
        <h2 id="home-kinds" className="text-lg font-bold">
          무엇을 예약하나요
        </h2>
        <ul className="grid grid-cols-3 gap-2 tablet:grid-cols-6">
          {(Object.keys(KINDS) as BusinessKind[]).map((kind) => (
            <li key={kind}>
              <Link
                href={`/category/${kind}`}
                className="flex flex-col items-center gap-2 rounded-2xl border border-line bg-white px-2 py-4 hover:border-brand"
              >
                <span className={`grid size-12 place-items-center rounded-2xl ${TONE[kind]}`}>
                  <Icon name={KIND_ICON[kind]} className="size-6" />
                </span>
                <span className="text-sm font-semibold">{KINDS[kind].name}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="home-top" className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between gap-3">
          <h2 id="home-top" className="text-lg font-bold">
            평점 높은 곳
          </h2>
          <Link href="/category/all" className="text-sm font-semibold text-brand">
            전체 보기
          </Link>
        </div>
        {entries ? <CardGrid entries={top} /> : <Loading />}
      </section>
    </>
  );
}

"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ratingOf } from "@/domain/business";
import { Bubble } from "@/ui/bubble";
import { Icon, KIND_ICON } from "@/ui/icons";
import { CardGrid, Loading, Perks, TONE } from "@/ui/shop";
import { usePlatform } from "@/ui/store";

// 검색창 아래의 빠른 답. 예시 업체에서 결과가 나오는 말만 둔다.
const QUICK = ["성수", "한식", "미용실", "미팅룸"];

/** 손님용 첫 화면: 22OS가 묻고 손님이 답하는 검색, 홍보 배너, 카테고리, 평점 높은 곳 */
export function Home() {
  const { entries, banners, categories } = usePlatform();
  const router = useRouter();

  const top = [...(entries ?? [])]
    .filter((e) => e.reviews.length > 0)
    .sort((a, b) => ratingOf(b.reviews).avg - ratingOf(a.reviews).avg || b.reviews.length - a.reviews.length)
    .slice(0, 6);

  return (
    <div className="flex flex-col gap-10">
      {/* 22OS가 말을 걸고(왼쪽), 손님이 검색으로 답한다(오른쪽). 로고의 말풍선에서 온 모양이다. */}
      <section className="rounded-[2rem] bg-brand-soft px-4 py-6 tablet:px-8 tablet:py-10">
        <div className="mx-auto flex max-w-2xl flex-col gap-3">
          <h1 className="say relative self-start rounded-[1.75rem] rounded-bl-md bg-brand px-5 py-4 text-2xl font-extrabold leading-[1.3] tracking-tight text-white tablet:px-7 tablet:py-5 tablet:text-[2rem]">
            오늘은 어디를 예약할까요?
          </h1>
          <form
            role="search"
            className="say say-2 flex w-full max-w-xl items-center gap-2 self-end rounded-[1.75rem] rounded-br-md bg-white p-1.5 pl-5 shadow-[0_1px_0_rgb(0_0_0/0.04),0_8px_24px_-12px_rgb(11_133_84/0.35)] focus-within:ring-2 focus-within:ring-brand"
            onSubmit={(e) => {
              e.preventDefault();
              const q = String(new FormData(e.currentTarget).get("q") ?? "").trim();
              router.push(q ? `/category/all?q=${encodeURIComponent(q)}` : "/category/all");
            }}
          >
            <input
              name="q"
              type="search"
              aria-label="가게 찾기"
              placeholder="가게 이름, 지역, 메뉴로 찾아 보세요"
              className="min-h-12 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-gray-400"
            />
            <button type="submit" aria-label="찾기" className="grid size-12 shrink-0 place-items-center rounded-full bg-brand text-white hover:bg-brand-dark">
              <Icon name="search" className="size-5" />
            </button>
          </form>
          <ul className="say say-3 flex flex-wrap justify-end gap-2" aria-label="빠른 답">
            {QUICK.map((q) => (
              <li key={q}>
                <Link
                  href={`/category/all?q=${encodeURIComponent(q)}`}
                  className="inline-flex min-h-10 items-center rounded-full border border-brand/25 bg-white/70 px-3.5 text-sm font-semibold text-brand hover:bg-white"
                >
                  {q}
                </Link>
              </li>
            ))}
          </ul>
        </div>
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
                    className={`flex h-full min-h-40 flex-col justify-between gap-6 rounded-3xl p-6 ${TONE[entry.business.kind]}`}
                  >
                    <span>
                      <strong className="block text-xl font-extrabold leading-snug tracking-tight">{banner.title}</strong>
                      <span className="mt-1.5 block text-sm opacity-80">{banner.text}</span>
                    </span>
                    <div className="flex flex-col gap-3">
                      <Perks entry={entry} className="" />
                      <span className="flex items-center justify-between gap-2 text-sm font-semibold">
                        {entry.business.name}
                        <span className="rounded-full bg-white/70 px-2 py-0.5 text-[11px] font-medium">추천</span>
                      </span>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section aria-labelledby="home-kinds" className="flex flex-col gap-4">
        <h2 id="home-kinds" className="text-xl font-extrabold tracking-tight">
          무엇을 예약하나요
        </h2>
        <ul className="grid grid-cols-3 gap-y-5 tablet:grid-cols-6">
          {/* 업종이 하나도 없는 카테고리는 가게가 나올 수 없으니 감춘다 */}
          {categories
            .filter((c) => c.kinds.length > 0)
            .map((c) => (
              <li key={c.id}>
                <Link href={`/category/${c.id}`} className="group flex flex-col items-center gap-2 py-1">
                  <span className="grid size-16 place-items-center rounded-full bg-canvas text-ink transition-colors group-hover:bg-brand-soft group-hover:text-brand">
                    <Icon name={KIND_ICON[c.kinds[0]]} className="size-7" />
                  </span>
                  <span className="text-sm font-semibold">{c.name}</span>
                </Link>
              </li>
            ))}
        </ul>
      </section>

      <section aria-labelledby="home-top" className="flex flex-col gap-4">
        <div className="flex items-baseline justify-between gap-3">
          <h2 id="home-top" className="text-xl font-extrabold tracking-tight">
            평점 높은 곳
          </h2>
          <Link href="/category/all" className="text-sm font-semibold text-brand">
            전체 보기
          </Link>
        </div>
        {entries ? <CardGrid entries={top} /> : <Loading />}
      </section>

      {/* 22OS가 하는 일을 한 번의 대화로 보여 준다: 손님의 말이 가게에 닿고, 가게의 답이 돌아온다 */}
      <section aria-labelledby="home-pair" className="grid gap-6 rounded-[2rem] bg-canvas px-5 py-8 tablet:px-10 tablet:py-10 desktop:grid-cols-2 desktop:items-center">
        <div className="flex flex-col gap-2">
          <h2 id="home-pair" className="text-2xl font-extrabold leading-snug tracking-tight">
            22는 너와 나,
            <br />
            손님과 가게를 잇습니다
          </h2>
          <p className="max-w-sm text-[15px] leading-relaxed text-muted">
            예약하면서 고른 자리와 메뉴, 전하고 싶은 말이 그대로 가게에 닿습니다. 가게가 준비한 내용은 내 예약에서 바로 확인합니다.
          </p>
        </div>
        <div className="flex flex-col gap-2" role="img" aria-label="예시 대화: 손님이 내일 12시 두 명 예약과 오이를 빼 달라는 말을 전하고, 가게가 A-2 테이블로 준비하겠다고 답한다">
          <Bubble from="me" tone="bg-brand text-white">
            내일 12시, 두 명이요. A-2 테이블로 부탁해요.
          </Bubble>
          <Bubble from="them" tone="bg-white">
            A-2로 준비해 둘게요.
          </Bubble>
          <Bubble from="me" tone="bg-brand text-white">
            닭갈비 2인분, 오이는 빼 주세요.
          </Bubble>
          <Bubble from="them" tone="bg-white">
            확인했어요. 내일 만나요.
          </Bubble>
        </div>
      </section>
    </div>
  );
}

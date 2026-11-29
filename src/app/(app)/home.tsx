"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { baseKind, ratingOf, type TopBanner } from "@/domain/business";
import { Bubble } from "@/ui/bubble";
import { Icon, KIND_ICON } from "@/ui/icons";
import { CardGrid, Loading, Perks, TONE } from "@/ui/shop";
import { usePlatform } from "@/ui/store";

// 검색창 아래의 빠른 답. 예시 업체에서 결과가 나오는 말만 둔다.
const QUICK = ["성수", "한식", "미용실", "미팅룸"];

// 이벤트 배너를 눌렀을 때 여는 안내 창의 내용. 배너 이미지 안의 글은 휴대폰에서 작아서 읽기 어렵고 화면 낭독기도 읽지 못해서 같은 내용을 글로 적어 둔다.
// shortcut: 이벤트가 하나뿐이라 여기에 고정해 둔다. 이벤트를 운영자가 등록하게 되면 배너와 함께 DB로 옮긴다.
const EVENT = {
  credit: "Gemini AI 생성",
  title: "22OS가 쏜다! 우리 동네 가족매장 특별 콜라보",
  stores: "미용실 × 정육·식당 × 앵무새 카페",
  perks: ["앵무새 카페 입장료 무료 (체험 필수)", "달콤한 앵무새 간식 증정", "22OS가 준비한 특별 간식"],
  steps: ["방문 전에 가게 앞 배너 사진을 찍습니다.", "매장 체험 뒤 직원에게 보여 줍니다. (사장님 확인 필수)", "방문 후기와 인증을 남기면 피드백 상금을 드립니다."],
  note: "준비된 수량(50개)이 소진되면 조기 마감될 수 있습니다. 체험 인증과 사장님 확인이 끝나야 적용됩니다.",
};

/**
 * 첫 화면 맨 위의 배너. 휴대폰과 태블릿에서는 한 장씩 보이고 5초마다 다음 장으로 늘 넘어간다. 밀거나 점을 눌러 넘길 수도 있다.
 * PC에서는 세 장까지 나란히 보인다. 배너를 누르면 총관리자가 정한 주소로 가고, 주소가 없는 이벤트 배너는 안내 창을 연다.
 */
function TopBanners({ banners }: { banners: TopBanner[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);
  // 손님이 직접 넘기면 값을 바꿔서, 그때부터 다시 5초를 세게 한다
  const [touched, setTouched] = useState(0);

  const go = (i: number) => {
    const el = track.current;
    // 움직임을 줄여 달라고 한 손님에게는 미끄러지지 않고 바로 바꾼다
    if (el) el.scrollTo({ left: i * el.clientWidth, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };

  useEffect(() => {
    // 움직임을 줄여 달라고 한 손님에게는 자동으로 넘기지 않는다
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => {
      const el = track.current;
      // 자세히 보는 창이 열려 있거나, 다른 탭을 보고 있거나, 배너에 마우스나 초점이 올라가 있을 때는 넘기지 않는다
      if (!el || dialog.current?.open || document.hidden || el.matches(":hover, :focus-within")) return;
      el.scrollTo({ left: ((Math.round(el.scrollLeft / el.clientWidth) + 1) % banners.length) * el.clientWidth, behavior: "smooth" });
    }, 5000);
    return () => clearInterval(timer);
  }, [touched, banners.length]);

  return (
    <figure className="flex flex-col gap-2">
      <div
        ref={track}
        role="group"
        aria-roledescription="슬라이드"
        aria-label="이벤트 배너"
        onPointerDown={() => setTouched((n) => n + 1)}
        onScroll={(e) => setAt(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
        className="flex snap-x snap-mandatory gap-3 overflow-x-auto rounded-3xl [scrollbar-width:none]"
      >
        {banners.map((banner, i) => {
          const frame = `relative block aspect-[16/9] w-full shrink-0 snap-center overflow-hidden rounded-3xl desktop:w-[calc((100%-1.5rem)/3)] ${banner.tone}`;
          const image = (hint: string) => (
            <Image src={banner.src} alt={`${banner.alt}${hint}`} fill sizes="(min-width: 68.75rem) 22rem, 100vw" preload={i === 0} className="object-contain" />
          );
          if (banner.link)
            return banner.link.startsWith("/") ? (
              <Link key={banner.id} href={banner.link} className={frame}>
                {image("")}
              </Link>
            ) : (
              <a key={banner.id} href={banner.link} target="_blank" rel="noopener noreferrer" className={frame}>
                {image(" (새 창에서 열림)")}
              </a>
            );
          if (banner.detail)
            return (
              <button key={banner.id} type="button" aria-haspopup="dialog" onClick={() => dialog.current?.showModal()} className={frame}>
                {image(" 눌러서 자세히 보기")}
              </button>
            );
          return (
            <div key={banner.id} className={frame}>
              {image("")}
            </div>
          );
        })}
      </div>

      <div className="flex items-center justify-between gap-3 px-1 text-[11px] text-muted">
        <span className="flex items-center gap-1 desktop:hidden">
          {banners.map((banner, i) => (
            <button
              key={banner.id}
              type="button"
              aria-label={`배너 ${i + 1} 보기`}
              aria-current={i === at}
              onClick={() => {
                setTouched((n) => n + 1);
                go(i);
              }}
              className="grid size-6 place-items-center"
            >
              <span className={`block h-1.5 rounded-full transition-all ${i === at ? "w-4 bg-brand" : "w-1.5 bg-gray-300"}`} />
            </button>
          ))}
        </span>
        <figcaption className="ml-auto">이벤트 이미지 출처: {EVENT.credit}</figcaption>
      </div>

      <dialog
        ref={dialog}
        aria-labelledby="event-title"
        // 바깥(어두운 부분)을 누르면 닫는다
        onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
        className="m-auto w-[min(34rem,calc(100%-2rem))] rounded-3xl bg-white p-0 text-ink backdrop:bg-black/50"
      >
        <div className="flex flex-col gap-4 p-5">
          <div>
            <h2 id="event-title" className="text-xl font-extrabold leading-snug tracking-tight">
              {EVENT.title}
            </h2>
            <p className="mt-1 text-sm font-semibold text-brand">{EVENT.stores}</p>
          </div>
          <div>
            <h3 className="text-sm font-bold">가게를 방문해 체험하고 인증하면</h3>
            <ul className="mt-1.5 list-disc space-y-1 pl-5 text-sm">
              {EVENT.perks.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="text-sm font-bold">참여 방법</h3>
            <ol className="mt-1.5 list-decimal space-y-1 pl-5 text-sm">
              {EVENT.steps.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ol>
          </div>
          <p className="rounded-xl bg-canvas p-3 text-xs text-muted">{EVENT.note}</p>
          <div className="flex gap-2">
            <button type="button" className="min-h-12 flex-1 rounded-xl border border-line bg-white px-4 text-sm font-semibold" onClick={() => dialog.current?.close()}>
              닫기
            </button>
            <Link href="/store/parrot" className="inline-flex min-h-12 flex-[2] items-center justify-center rounded-xl bg-brand px-4 text-sm font-semibold text-white">
              앵무새 카페 예약하기
            </Link>
          </div>
        </div>
      </dialog>
    </figure>
  );
}

/** 손님용 첫 화면: 22OS가 묻고 손님이 답하는 검색, 홍보 배너, 카테고리, 평점 높은 곳 */
export function Home() {
  const { entries, banners, categories, topBanners } = usePlatform();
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

      {topBanners.length > 0 && <TopBanners banners={topBanners} />}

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
                    className={`flex h-full min-h-40 flex-col justify-between gap-6 rounded-3xl p-6 ${TONE[baseKind(entry.business.kind)]}`}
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
                    <Icon name={KIND_ICON[baseKind(c.kinds[0])]} className="size-7" />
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

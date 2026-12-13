"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { TopBanner } from "@/domain/banner";
import { baseKind, KINDS } from "@/domain/business";
import { Bubble } from "@/ui/bubble";
import { Icon, KIND_ICON } from "@/ui/icons";
import { BannerImage, CardGrid, Loading, NEEDS, Perks, TONE } from "@/ui/shop";
import { usePlatform } from "@/ui/store";

/**
 * 첫 화면 맨 위의 배너. 휴대폰과 태블릿에서는 한 장씩 보이고 5초마다 다음 장으로 늘 넘어간다. 밀거나 점을 눌러 넘길 수도 있다.
 * PC에서는 세 장까지 나란히 보인다. 눌렀을 때 일어나는 일(연결 페이지로 가기, 안내 창 열기)은 총관리자가 배너 관리에서 정한다.
 */
function TopBanners({ banners }: { banners: TopBanner[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);
  // 손님이 직접 넘기면 값을 바꿔서, 그때부터 다시 5초를 세게 한다
  const [touched, setTouched] = useState(0);
  // 안내 창에 보여 줄 배너
  const [opened, setOpened] = useState<TopBanner | null>(null);
  const detail = opened?.action.type === "detail" ? opened.action : null;
  const credits = [...new Set(banners.map((b) => b.credit).filter(Boolean))];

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
      // 안내 창이 열려 있거나, 다른 탭을 보고 있거나, 배너에 마우스나 초점이 올라가 있을 때는 넘기지 않는다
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
        aria-label="배너"
        onPointerDown={() => setTouched((n) => n + 1)}
        onScroll={(e) => setAt(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
        className="flex snap-x snap-mandatory gap-3 overflow-x-auto rounded-3xl [scrollbar-width:none]"
      >
        {banners.map((banner, i) => {
          const frame = "relative block aspect-[16/9] w-full shrink-0 snap-center overflow-hidden rounded-3xl desktop:w-[calc((100%-1.5rem)/3)]";
          const style = { backgroundColor: banner.bg };
          const action = banner.action;
          if (action.type === "link")
            return action.href.startsWith("/") ? (
              <Link key={banner.id} href={action.href} className={frame} style={style}>
                <BannerImage banner={banner} eager={i === 0} />
              </Link>
            ) : (
              <a key={banner.id} href={action.href} target="_blank" rel="noopener noreferrer" className={frame} style={style}>
                <BannerImage banner={banner} eager={i === 0} hint=" (새 창에서 열림)" />
              </a>
            );
          if (action.type === "detail")
            return (
              <button
                key={banner.id}
                type="button"
                aria-haspopup="dialog"
                onClick={() => {
                  setOpened(banner);
                  dialog.current?.showModal();
                }}
                className={frame}
                style={style}
              >
                <BannerImage banner={banner} eager={i === 0} hint=" 눌러서 자세히 보기" />
              </button>
            );
          return (
            <div key={banner.id} className={frame} style={style}>
              <BannerImage banner={banner} eager={i === 0} />
            </div>
          );
        })}
      </div>

      <div className="flex items-center justify-between gap-3 px-1 text-[11px] text-muted">
        {banners.length > 1 && (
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
        )}
        {credits.length > 0 && <figcaption className="ml-auto">이미지 출처: {credits.join(", ")}</figcaption>}
      </div>

      <dialog
        ref={dialog}
        aria-labelledby="banner-detail-title"
        // 바깥(어두운 부분)을 누르면 닫는다
        onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
        className="m-auto w-[min(34rem,calc(100%-2rem))] rounded-3xl bg-surface p-0 text-ink backdrop:bg-black/50"
      >
        {detail && (
          <div className="flex flex-col gap-4 p-5">
            <h2 id="banner-detail-title" className="text-xl font-extrabold leading-snug tracking-tight">
              {detail.title}
            </h2>
            <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">{detail.body}</p>
            <div className="flex gap-2">
              <button type="button" className="min-h-12 flex-1 rounded-xl border border-line bg-surface px-4 text-sm font-semibold" onClick={() => dialog.current?.close()}>
                닫기
              </button>
              {detail.button &&
                (detail.button.href.startsWith("/") ? (
                  <Link href={detail.button.href} className="inline-flex min-h-12 flex-[2] items-center justify-center rounded-xl bg-brand px-4 text-sm font-semibold text-white">
                    {detail.button.label}
                  </Link>
                ) : (
                  <a href={detail.button.href} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-12 flex-[2] items-center justify-center rounded-xl bg-brand px-4 text-sm font-semibold text-white">
                    {detail.button.label}
                  </a>
                ))}
            </div>
          </div>
        )}
      </dialog>
    </figure>
  );
}

/**
 * 손님용 첫 화면. 위에서부터 검색(검색어 + 맞출 조건), 6개 분야, 업종별 예시 카드, 이벤트 배너, 매장 목록, 22OS 설명.
 * 업종이 달라도 같은 예약 순서에 칸 이름만 바뀐다는 것이 먼저 읽히게 6개 분야를 검색 바로 아래에 둔다.
 */
export function Home() {
  const { entries, banners, categories, topBanners } = usePlatform();
  // 총관리자가 숨긴 배너는 뺀다
  const shown = topBanners.filter((b) => !b.hidden);
  const router = useRouter();
  // 고른 조건. 검색어와 섞지 않고 따로 들고 있다가 찾기를 누르면 함께 넘긴다.
  const [needs, setNeeds] = useState<string[]>([]);
  const kindName = (kind: string) => categories.find((c) => c.kinds.includes(kind))?.name ?? KINDS[kind].name;

  return (
    <div className="flex flex-col gap-10">
      {/* 제목, 검색창, 조건 칩의 왼쪽 선을 맞춘다 */}
      <section className="rounded-[2rem] bg-brand-soft px-4 py-6 tablet:px-8 tablet:py-10">
        <div className="mx-auto flex max-w-2xl flex-col gap-4">
          <h1 className="text-2xl font-extrabold leading-snug tracking-tight tablet:text-[2rem]">이번엔 뭘 맞춰 둘까요?</h1>
          <form
            role="search"
            className="flex w-full items-center gap-2 rounded-2xl bg-surface p-1.5 pl-4 shadow-[0_1px_0_rgb(0_0_0/0.04),0_8px_24px_-12px_rgb(11_133_84/0.35)] focus-within:ring-2 focus-within:ring-brand"
            onSubmit={(e) => {
              e.preventDefault();
              const params = new URLSearchParams();
              const q = String(new FormData(e.currentTarget).get("q") ?? "").trim();
              if (q) params.set("q", q);
              if (needs.length > 0) params.set("need", needs.join(","));
              const qs = params.toString();
              router.push(qs ? `/category/all?${qs}` : "/category/all");
            }}
          >
            <input
              name="q"
              type="search"
              aria-label="가게 찾기"
              placeholder="지역·가게 + 꼭 맞출 조건 (예: 성수 창가, 컷 상담)"
              className="min-h-12 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-gray-400"
            />
            <button type="submit" aria-label="찾기" className="grid size-12 shrink-0 place-items-center rounded-full bg-brand text-white hover:bg-brand-dark">
              <Icon name="search" className="size-5" />
            </button>
          </form>
          <div role="group" aria-label="꼭 맞출 조건" className="flex flex-wrap gap-2">
            {NEEDS.map((n) => {
              const on = needs.includes(n.key);
              return (
                <button
                  key={n.key}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setNeeds(on ? needs.filter((k) => k !== n.key) : [...needs, n.key])}
                  className={`inline-flex min-h-10 items-center gap-1 rounded-full border px-3.5 text-sm font-semibold ${on ? "border-brand bg-brand text-white" : "border-brand/25 bg-surface/70 text-brand hover:bg-surface"}`}
                >
                  {on && <Icon name="check" className="size-4" />}
                  {n.label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <section aria-labelledby="home-kinds" className="flex flex-col gap-4">
        <div className="flex flex-col gap-1 break-keep">
          <h2 id="home-kinds" className="text-xl font-extrabold tracking-tight">
            업종은 달라도 예약 순서는 같아요
          </h2>
          <p className="text-sm text-muted">일정, 자리나 담당자, 메뉴, 예약자 순서는 같고 업종마다 칸 이름만 바뀌어요.</p>
        </div>
        {/* 휴대폰은 3개씩 두 줄, 태블릿부터 한 줄. 이름이 길어도(식당·카페) 꺾이지 않게 한 줄로 둔다 */}
        <ul className="grid grid-cols-3 items-start gap-y-5 tablet:grid-cols-6">
          {/* 업종이 하나도 없는 카테고리는 가게가 나올 수 없으니 감춘다 */}
          {categories
            .filter((c) => c.kinds.length > 0)
            .map((c) => (
              <li key={c.id}>
                <Link href={`/category/${c.id}`} className="group flex flex-col items-center gap-2 py-1">
                  <span className="grid size-16 place-items-center rounded-full bg-canvas text-ink transition-colors group-hover:bg-brand-soft group-hover:text-brand">
                    <Icon name={KIND_ICON[baseKind(c.kinds[0])]} className="size-7" />
                  </span>
                  <span className="whitespace-nowrap text-sm font-semibold">{c.name}</span>
                </Link>
              </li>
            ))}
        </ul>
      </section>

      {banners.length > 0 && entries && (
        <section aria-label="업종별 예시">
          {/* 카드 네 장이 같은 줄 틀(subgrid)을 나눠 써서 높이와 체크 줄 시작선이 맞는다 */}
          <ul className="-mx-4 grid snap-x snap-mandatory auto-cols-[82%] grid-flow-col grid-rows-[auto_auto_auto] gap-x-3 overflow-x-auto px-4 [scrollbar-width:none] tablet:-mx-6 tablet:auto-cols-[46%] tablet:px-6 desktop:mx-0 desktop:auto-cols-fr desktop:px-0">
            {banners.map((banner) => {
              const entry = entries.find((e) => e.business.id === banner.businessId);
              if (!entry) return null;
              return (
                <li key={banner.businessId} className="row-span-3 grid snap-start grid-rows-subgrid">
                  <Link href={`/store/${entry.business.id}`} className={`row-span-3 grid grid-rows-subgrid gap-y-4 break-keep rounded-3xl p-6 ${TONE[baseKind(entry.business.kind)]}`}>
                    <span>
                      <strong className="block text-xl font-extrabold leading-snug tracking-tight">{banner.title}</strong>
                      <span className="mt-1.5 block text-sm opacity-80">{banner.text}</span>
                    </span>
                    <Perks entry={entry} className="self-start" />
                    <span className="flex items-end justify-between gap-2 text-sm font-semibold">
                      {entry.business.name}
                      <span className="shrink-0 rounded-full bg-white/70 px-2 py-0.5 text-[11px] font-medium">{kindName(entry.business.kind)}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {/* 이벤트 배너는 출처와 함께 맨 아래(예시 카드 다음)에 둔다. 그림은 원본 비율 그대로 보인다(contain) */}
      {shown.length > 0 && <TopBanners banners={shown} />}

      {/* 위의 예시 카드(분야별 대표)와 달리 전체 가게를 둘러보는 목록. 별점이 아니라 맞출 조건이 먼저 읽히게 한다 */}
      <section aria-labelledby="home-all" className="flex flex-col gap-4">
        <div className="flex items-baseline justify-between gap-3">
          <h2 id="home-all" className="text-xl font-extrabold tracking-tight">
            조건 바로 맞추는 매장
          </h2>
          <Link href="/category/all" className="text-sm font-semibold text-brand">
            전체 보기
          </Link>
        </div>
        {entries ? <CardGrid entries={entries.slice(0, 6)} /> : <Loading />}
      </section>

      {/* 22OS가 하는 일을 한 번의 대화로 보여 준다: 손님이 맞출 조건과 요청을 전하고, 가게가 확인한다 */}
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
        <div className="flex flex-col gap-2" role="img" aria-label="예시 대화: 손님이 내일 12시 두 명, 자리 지정과 조용히 진행해 달라는 사전 요청을 전하고, 가게가 확인했다고 답한다">
          <Bubble from="me" tone="bg-brand text-white">
            내일 12시 · 2명 · 자리 지정
          </Bubble>
          <Bubble from="them" tone="bg-surface">
            지정 자리 확인했어요.
          </Bubble>
          <Bubble from="me" tone="bg-brand text-white">
            사전 요청 · 조용히 진행
          </Bubble>
          <Bubble from="them" tone="bg-surface">
            요청 확인했어요. 맞춰 준비할게요.
          </Bubble>
        </div>
      </section>

      <footer className="border-t border-line pt-5 text-center text-xs text-muted">22OS | Planning: Minhee · Dev: Jeonghun</footer>
    </div>
  );
}

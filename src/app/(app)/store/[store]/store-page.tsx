"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { findMenu, KINDS } from "@/domain/business";
import * as cls from "@/ui/classes";
import { won } from "@/ui/format";
import { Icon } from "@/ui/icons";
import { menuRanks } from "@/domain/summary";
import { Thumb } from "@/ui/photo";
import { Cover, Loading, MenuSearch, PopularBadge, RatingLine, SaveButton, Tags } from "@/ui/shop";
import { usePlatform } from "@/ui/store";
import { Booking } from "./booking";
import { Reviews } from "./reviews";

type Tab = "book" | "menu" | "reviews";

// PC 폭(Tailwind의 desktop)에서는 예약이 오른쪽에 늘 붙어 있다
const WIDE = "(min-width: 68.75rem)";
function watchWide(change: () => void) {
  const media = window.matchMedia(WIDE);
  media.addEventListener("change", change);
  return () => media.removeEventListener("change", change);
}

const hour = (h: number) => `${String(Math.floor(h)).padStart(2, "0")}:${h % 1 ? "30" : "00"}`;

/**
 * 손님이 보는 가게 페이지: 소개 아래에 예약, 메뉴, 리뷰를 탭으로 한 번에 하나만 보여 준다.
 * 예약 단계에도 메뉴가 나오므로, 둘을 함께 쌓으면 같은 목록이 두 번 보인다.
 * PC에서는 예약이 오른쪽에 붙어 있고 탭은 메뉴와 리뷰만 바꾼다.
 */
export function StorePage({ id }: { id: string }) {
  const { entries } = usePlatform();
  const wide = useSyncExternalStore(watchWide, () => window.matchMedia(WIDE).matches, () => false);
  // 내 예약의 "리뷰 쓰기"는 #reviews를 달고 온다
  const [tab, setTab] = useState<Tab>(() => (typeof window !== "undefined" && window.location.hash === "#reviews" ? "reviews" : "book"));
  const [q, setQ] = useState("");
  if (!entries) return <Loading />;
  const entry = entries.find((e) => e.business.id === id);
  if (!entry)
    return (
      <div className="flex flex-col items-center gap-3 rounded-2xl bg-surface p-8 text-center">
        <p className="font-semibold">이 주소의 가게를 찾을 수 없습니다.</p>
        <Link href="/category/all" className={`${cls.primary} inline-flex items-center`}>
          가게 둘러보기
        </Link>
      </div>
    );

  const b = entry.business;
  const label = KINDS[b.kind].labels.menu;
  const found = findMenu(b.menu, q);
  const ranks = menuRanks(b.menu, entry.ops.visits);
  const tabs: { key: Tab; text: string }[] = [
    ...(wide ? [] : [{ key: "book" as const, text: "예약" }]),
    ...(b.menu.length > 0 ? [{ key: "menu" as const, text: label }] : []),
    { key: "reviews", text: `리뷰 ${entry.reviews.length}` },
  ];
  // 고른 탭이 지금 없으면(PC의 예약, 메뉴가 없는 가게의 메뉴) 첫 탭을 보여 준다
  const on = tabs.some((t) => t.key === tab) ? tab : tabs[0].key;
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 desktop:grid-cols-[minmax(0,1fr)_380px] desktop:items-start">
      <section className="flex flex-col gap-4">
        <div className="relative">
          <Cover entry={entry} className="h-44 rounded-[2rem] tablet:h-56" />
          <SaveButton business={b} className="absolute right-3 top-3" />
        </div>
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h1 className="text-2xl font-extrabold tracking-tight">{b.name}</h1>
            <RatingLine reviews={entry.reviews} />
          </div>
          {b.intro && <p>{b.intro}</p>}
          <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
            <li>{KINDS[b.kind].name}</li>
            {b.area && (
              <li className="inline-flex items-center gap-1">
                <Icon name="pin" className="size-4" />
                {b.area}
              </li>
            )}
            <li className="inline-flex items-center gap-1">
              <Icon name="clock" className="size-4" />
              예약 {hour(b.hours.open)}~{hour(b.hours.close)}
            </li>
          </ul>
          <Tags business={b} />
        </div>
      </section>

      {tabs.length > 1 && (
        <div role="tablist" aria-label="예약과 가게 정보" className="grid auto-cols-fr grid-flow-col gap-1 rounded-2xl bg-canvas p-1">
          {tabs.map((t) => (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={on === t.key}
              onClick={() => setTab(t.key)}
              className={`min-h-11 rounded-xl text-sm font-semibold ${on === t.key ? "bg-surface text-ink shadow-sm" : "text-muted"}`}
            >
              {t.text}
            </button>
          ))}
        </div>
      )}

      {/* 탭을 오가도 고르던 내용이 남도록 예약은 감추기만 한다 */}
      <div hidden={!wide && on !== "book"} className="desktop:col-start-2 desktop:row-span-3 desktop:row-start-1">
        <Booking entry={entry} />
      </div>

      {on === "menu" && (
        <div role="tabpanel" aria-label={label} className="-mt-2 flex flex-col gap-3">
          <MenuSearch count={b.menu.length} label={label} value={q} onChange={setQ} />
          {found.length === 0 && <p className="rounded-2xl bg-surface p-6 text-center text-sm text-muted">찾는 {label}이(가) 없습니다.</p>}
          <ul hidden={found.length === 0} className={`divide-y divide-line rounded-2xl border border-line bg-surface ${cls.scroll}`}>
            {found.map((m) => (
              <li key={m.id} className="flex items-center gap-3 px-4 py-3">
                {m.photo && <Thumb path={m.photo} alt={`${m.name} 사진`} className="size-16" />}
                <span className="min-w-0 flex-1">
                  <span className="font-semibold">{m.name}</span>
                  <PopularBadge rank={ranks[m.id]} popular={m.popular} />
                  {m.note && <span className="ml-2 text-sm text-muted">{m.note}</span>}
                </span>
                <span className="shrink-0 font-semibold tabular-nums">{won(m.price)}</span>
              </li>
            ))}
          </ul>
          {!wide && (
            <button type="button" className={`${cls.primary} min-h-12 text-base`} onClick={() => setTab("book")}>
              예약하기
            </button>
          )}
        </div>
      )}
      {on === "reviews" && (
        <div role="tabpanel" aria-label="리뷰" className={tabs.length > 1 ? "-mt-2" : ""}>
          <Reviews entry={entry} />
        </div>
      )}
    </div>
  );
}

"use client";

import { useState } from "react";
import Link from "next/link";
import { KINDS } from "@/domain/business";
import * as cls from "@/ui/classes";
import { won } from "@/ui/format";
import { Icon } from "@/ui/icons";
import { Cover, Loading, RatingLine, SaveButton, Tags } from "@/ui/shop";
import { usePlatform, type Entry } from "@/ui/store";
import { Booking } from "./booking";
import { Reviews } from "./reviews";

/** 메뉴와 리뷰는 한 번에 하나만 보여 준다. 메뉴가 없는 가게는 리뷰만 보인다. */
function MenuOrReviews({ entry }: { entry: Entry }) {
  const b = entry.business;
  const label = KINDS[b.kind].labels.menu;
  // 내 예약의 "리뷰 쓰기"는 #reviews를 달고 온다. 이 컴포넌트는 브라우저에서만 그려지므로 주소를 읽어도 된다.
  const [tab, setTab] = useState<"menu" | "reviews">(() => (b.menu.length === 0 || window.location.hash === "#reviews" ? "reviews" : "menu"));
  if (b.menu.length === 0) return <Reviews entry={entry} />;

  const tabs = [
    { key: "menu", text: label },
    { key: "reviews", text: `리뷰 ${entry.reviews.length}` },
  ] as const;
  return (
    <div className="flex flex-col gap-4">
      <div role="tablist" aria-label={`${label}와 리뷰`} className="grid grid-cols-2 gap-1 rounded-2xl bg-canvas p-1">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={tab === t.key}
            onClick={() => setTab(t.key)}
            className={`min-h-11 rounded-xl text-sm font-semibold ${tab === t.key ? "bg-white text-ink shadow-sm" : "text-muted"}`}
          >
            {t.text}
          </button>
        ))}
      </div>
      {tab === "menu" ? (
        <ul role="tabpanel" aria-label={label} className="divide-y divide-line rounded-2xl border border-line bg-white">
          {b.menu.map((m) => (
            <li key={m.id} className="flex items-baseline justify-between gap-3 px-4 py-3">
              <span className="min-w-0">
                <span className="font-semibold">{m.name}</span>
                {m.note && <span className="ml-2 text-sm text-muted">{m.note}</span>}
              </span>
              <span className="shrink-0 font-semibold tabular-nums">{won(m.price)}</span>
            </li>
          ))}
        </ul>
      ) : (
        <div role="tabpanel" aria-label="리뷰">
          <Reviews entry={entry} />
        </div>
      )}
    </div>
  );
}

const hour = (h: number) => `${String(Math.floor(h)).padStart(2, "0")}:${h % 1 ? "30" : "00"}`;

/** 손님이 보는 가게 페이지: 소개, 예약, 그리고 메뉴와 리뷰(탭으로 하나씩). 휴대폰에서는 이 순서로 쌓이고 PC에서는 예약이 오른쪽에 붙어 있다. */
export function StorePage({ id }: { id: string }) {
  const { entries } = usePlatform();
  if (!entries) return <Loading />;
  const entry = entries.find((e) => e.business.id === id);
  if (!entry)
    return (
      <div className="flex flex-col items-center gap-3 rounded-2xl bg-white p-8 text-center">
        <p className="font-semibold">이 주소의 가게를 찾을 수 없습니다.</p>
        <Link href="/category/all" className={`${cls.primary} inline-flex items-center`}>
          가게 둘러보기
        </Link>
      </div>
    );

  const b = entry.business;
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 desktop:grid-cols-[minmax(0,1fr)_380px] desktop:items-start">
      <section className="flex flex-col gap-4">
        <div className="relative">
          <Cover business={b} className="h-44 rounded-[2rem] tablet:h-56" />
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

      <Booking entry={entry} className="desktop:col-start-2 desktop:row-span-2 desktop:row-start-1" />
      <MenuOrReviews entry={entry} />
    </div>
  );
}

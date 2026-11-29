"use client";

import Link from "next/link";
import { KINDS } from "@/domain/business";
import * as cls from "@/ui/classes";
import { won } from "@/ui/format";
import { Icon } from "@/ui/icons";
import { Cover, Loading, RatingLine, SaveButton, Tags } from "@/ui/shop";
import { usePlatform } from "@/ui/store";
import { Booking } from "./booking";
import { Reviews } from "./reviews";

const hour = (h: number) => `${String(Math.floor(h)).padStart(2, "0")}:${h % 1 ? "30" : "00"}`;

/** 손님이 보는 가게 페이지: 소개, 예약, 리뷰. 휴대폰에서는 이 순서로 쌓이고 PC에서는 예약이 오른쪽에 붙어 있다. */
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

      <Booking entry={entry} className="desktop:col-start-2 desktop:row-span-3 desktop:row-start-1" />
      {b.menu.length > 0 && (
        <section aria-labelledby="menu-title" className="flex flex-col gap-3">
          <h2 id="menu-title" className="text-lg font-bold">
            {KINDS[b.kind].labels.menu}
          </h2>
          <ul className="divide-y divide-line rounded-2xl border border-line bg-white">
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
        </section>
      )}
      <Reviews entry={entry} />
    </div>
  );
}

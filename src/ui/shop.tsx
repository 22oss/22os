"use client";

// 손님 화면이 함께 쓰는 조각: 가게 표지, 별점, 저장 버튼, 가게 카드
import Link from "next/link";
import { KINDS, ratingOf, type Business, type BusinessKind, type Review } from "@/domain/business";
import { Icon, KIND_ICON } from "./icons";
import { toggleSaved, usePlatform, type Entry } from "./store";

export const TONE: Record<BusinessKind, string> = {
  restaurant: "bg-orange-100 text-orange-950",
  beauty: "bg-pink-100 text-pink-950",
  realestate: "bg-sky-100 text-sky-950",
  pcbang: "bg-violet-100 text-violet-950",
  coworking: "bg-teal-100 text-teal-950",
  other: "bg-gray-200 text-gray-900",
};

/** 사진을 받기 전까지 쓰는 표지: 업종 색 바탕에 가게 이름의 첫 두 글자를 크게 놓는다 */
export function Cover({ business, className = "" }: { business: Business; className?: string }) {
  const initials = [...business.name.replace(/\s/g, "")].slice(0, 2).join("");
  return (
    <div className={`relative overflow-hidden ${TONE[business.kind]} ${className}`} aria-hidden="true">
      <span className="absolute -bottom-[0.04em] left-3 text-[5rem] font-black leading-none tracking-tighter opacity-85">
        {initials}
      </span>
      <Icon name={KIND_ICON[business.kind]} className="absolute bottom-3 right-3 size-6 opacity-60" />
    </div>
  );
}

export function Stars({ value, className = "size-4" }: { value: number; className?: string }) {
  return (
    <span className="inline-flex" role="img" aria-label={`별점 ${value}점`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Icon key={n} name="star" className={`${className} ${n <= Math.round(value) ? "fill-star text-star" : "fill-gray-200 text-gray-200"}`} />
      ))}
    </span>
  );
}

/** ★ 4.7 리뷰 12 */
export function RatingLine({ reviews }: { reviews: Review[] }) {
  const { avg, count } = ratingOf(reviews);
  if (count === 0) return <span className="shrink-0 text-xs text-muted">아직 리뷰 없음</span>;
  return (
    <span className="inline-flex shrink-0 items-center gap-1 text-sm">
      <Icon name="star" className="size-4 fill-star text-star" />
      <b className="tabular-nums">{avg.toFixed(1)}</b>
      <span className="text-xs text-muted">리뷰 {count}</span>
    </span>
  );
}

export function SaveButton({ business, className = "" }: { business: Business; className?: string }) {
  const { saved } = usePlatform();
  const on = saved.includes(business.id);
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={`${business.name} 저장`}
      onClick={() => toggleSaved(business.id)}
      className={`grid size-11 place-items-center rounded-full bg-white shadow-sm ring-1 ring-black/5 ${on ? "text-rose-500" : "text-gray-500"} ${className}`}
    >
      <Icon name="heart" className={`size-5 ${on ? "fill-current" : ""}`} />
    </button>
  );
}

export function Tags({ business }: { business: Business }) {
  if (business.tags.length === 0) return null;
  return (
    <ul className="flex flex-wrap gap-1.5">
      {business.tags.map((t) => (
        <li key={t} className="rounded-md bg-canvas px-2 py-0.5 text-xs font-medium text-muted">
          {t}
        </li>
      ))}
    </ul>
  );
}

export function BusinessCard({ entry }: { entry: Entry }) {
  const b = entry.business;
  return (
    <li className="relative">
      <Link href={`/store/${b.id}`} className="flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-white hover:border-brand">
        <Cover business={b} className="h-28" />
        <div className="flex flex-1 flex-col gap-1.5 p-4">
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-bold leading-snug">{b.name}</h3>
            <RatingLine reviews={entry.reviews} />
          </div>
          <p className="flex gap-2 text-xs font-medium text-muted">
            <span>{KINDS[b.kind].name}</span>
            {b.area && <span>{b.area}</span>}
          </p>
          {b.intro && <p className="text-sm">{b.intro}</p>}
          <Tags business={b} />
        </div>
      </Link>
      <SaveButton business={b} className="absolute right-3 top-3" />
    </li>
  );
}

export function CardGrid({ entries }: { entries: Entry[] }) {
  return (
    <ul className="grid gap-3 tablet:grid-cols-2 desktop:grid-cols-3">
      {entries.map((e) => (
        <BusinessCard key={e.business.id} entry={e} />
      ))}
    </ul>
  );
}

export const Loading = () => <p className="rounded-2xl bg-white p-8 text-center text-sm text-muted">불러오는 중입니다.</p>;

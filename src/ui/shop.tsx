"use client";

// 손님 화면이 함께 쓰는 조각: 가게 표지, 별점, 저장 버튼, 가게 카드
import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import type { TopBanner } from "@/domain/banner";
import { baseKind, KINDS, ratingOf, type Business, type BusinessKind, type Review } from "@/domain/business";
import * as cls from "./classes";
import { Icon, KIND_ICON } from "./icons";
import { toggleSaved, usePlatform, type Entry } from "./store";

// 사진을 받기 전까지 쓰는 업종별 표지 색. 채도를 낮춰 여러 가게가 나란히 있어도 시끄럽지 않게 한다.
export const TONE: Record<BusinessKind, string> = {
  restaurant: "bg-[#f4ede3] text-[#5a4632]",
  cafe: "bg-[#efe6dc] text-[#4f3a2b]",
  beauty: "bg-[#f5e9ec] text-[#6a3f4b]",
  realestate: "bg-[#e7eef4] text-[#33506a]",
  pcbang: "bg-[#eceaf5] text-[#474271]",
  coworking: "bg-[#e4f0ea] text-[#2c5a48]",
  other: "bg-[#eeefef] text-[#3f4447]",
};

/**
 * 배너의 이미지. 바깥 칸(relative, 비율이 정해진 칸)을 채운다.
 * 앱 안의 이미지는 화면 크기에 맞춰 줄여서 보내고, 바깥 주소의 이미지는 그대로 가져온다.
 */
export function BannerImage({ banner, eager = false, hint = "" }: { banner: Pick<TopBanner, "src" | "alt" | "fit">; eager?: boolean; hint?: string }) {
  const fit = banner.fit === "cover" ? "object-cover" : "object-contain";
  if (banner.src.startsWith("/")) return <Image src={banner.src} alt={`${banner.alt}${hint}`} fill sizes="(min-width: 68.75rem) 22rem, 100vw" preload={eager} className={fit} />;
  // eslint-disable-next-line @next/next/no-img-element -- 총관리자가 적은 바깥 주소는 미리 허용해 둔 곳이 아니라서 next/image로 줄일 수 없다
  return <img src={banner.src} alt={`${banner.alt}${hint}`} loading={eager ? "eager" : "lazy"} className={`absolute inset-0 size-full ${fit}`} />;
}

/** 메뉴 이름 옆의 인기 표시. 판매량 3위 안이면 순위를, 아니면 사업주가 켠 "인기"를 보여 준다. */
export function PopularBadge({ rank, popular }: { rank?: number; popular?: boolean }) {
  if (!rank && !popular) return null;
  return (
    <span className={`ml-1.5 inline-block rounded-full px-2 py-0.5 align-middle text-[11px] font-bold ${rank === 1 ? "bg-brand text-white" : "bg-brand-soft text-brand"}`}>
      {rank ? `인기 ${rank}위` : "인기"}
    </span>
  );
}

/** 메뉴가 길 때만 나오는 찾기 칸 */
export function MenuSearch({ count, label, value, onChange }: { count: number; label: string; value: string; onChange: (value: string) => void }) {
  if (count <= 5) return null;
  return <input type="search" aria-label={`${label} 찾기`} placeholder={`${label} 이름으로 찾기`} value={value} onChange={(e) => onChange(e.target.value)} className={cls.field} />;
}

/**
 * 가게 표지. 사진이 있으면 바깥 칸(카드에서는 16:10)을 cover로 채운다.
 * 사진이 없거나 불러오지 못하면 기본 표지(업종 색 바탕에 업종 아이콘과 대표 조건 한 줄)를 보여 준다.
 */
export function Cover({ entry, className = "" }: { entry: Entry; className?: string }) {
  const b = entry.business;
  const [broken, setBroken] = useState(false);
  const tone = TONE[baseKind(b.kind)];
  if (b.image && !broken)
    return (
      <div className={`relative overflow-hidden ${tone} ${className}`}>
        <Image src={b.image.src} alt={`${b.name} 사진`} fill sizes="(min-width: 68.75rem) 34rem, 100vw" className="object-cover" onError={() => setBroken(true)} />
      </div>
    );
  return (
    <div className={`flex flex-col items-center justify-center gap-2 ${tone} ${className}`} aria-hidden="true">
      <Icon name={KIND_ICON[baseKind(b.kind)]} className="size-10" />
      <span className="text-sm font-semibold">{perksOf(entry)[0]}</span>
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
      className={`grid size-11 place-items-center rounded-full bg-surface shadow-sm ring-1 ring-black/5 ${on ? "text-rose-500" : "text-gray-500"} ${className}`}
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

/** 예약하면서 자리를 직접 고를 수 있는 곳인가. 사람을 고르는 업종과 자리를 아직 올리지 않은 곳은 아니다. */
export const picksSeat = (e: Entry) => KINDS[e.business.kind].booking === "floor" && e.ops.slots.some((s) => !s.hidden);

/** 22OS 예약으로 맞출 수 있는 것: 자리(또는 담당자) 지정, 요청사항 미리 전달. 맨 앞이 그 가게의 대표 조건이다. */
export function perksOf(entry: Entry): string[] {
  const kind = KINDS[entry.business.kind];
  const pick = picksSeat(entry) ? "자리 지정" : kind.booking === "person" && entry.ops.slots.length > 0 ? `${kind.labels.slot} 지정` : null;
  return pick ? [pick, "요청사항 미리 전달"] : ["요청사항 미리 전달"];
}

export function Perks({ entry, className = "text-brand" }: { entry: Entry; className?: string }) {
  return (
    <ul className={`flex flex-wrap gap-x-3 gap-y-1 text-xs font-semibold ${className}`}>
      {perksOf(entry).map((perk) => (
        <li key={perk} className="inline-flex items-center gap-1">
          <Icon name="check" className="size-3.5" />
          {perk}
        </li>
      ))}
    </ul>
  );
}

/** 홈 검색창 아래의 공통 조건. 검색어에 붙이지 않고 따로 골라, 둘러보기로 함께 넘긴다(?need=seat,request). */
export const NEEDS = [
  { key: "time", label: "시간 딱 맞추기" },
  { key: "seat", label: "자리 지정" },
  { key: "request", label: "요청 미리 적기" },
  { key: "change", label: "변경 편한 곳" },
] as const;

export function BusinessCard({ entry }: { entry: Entry }) {
  const b = entry.business;
  return (
    <li className="relative">
      <Link href={`/store/${b.id}`} className="group flex h-full flex-col">
        <Cover entry={entry} className="aspect-[16/10] rounded-3xl transition-opacity group-hover:opacity-90" />
        <div className="flex flex-1 flex-col gap-1.5 break-keep px-1 pt-3">
          <h3 className="text-[17px] font-bold leading-snug tracking-tight">{b.name}</h3>
          <p className="flex gap-2 text-xs font-medium text-muted">
            <span>{KINDS[b.kind].name}</span>
            {b.area && <span>{b.area}</span>}
          </p>
          <Perks entry={entry} />
          {b.intro && <p className="text-sm text-ink/80">{b.intro}</p>}
          <Tags business={b} />
          {/* 맞출 조건이 먼저 읽히게 별점은 맨 뒤에 둔다 */}
          <RatingLine reviews={entry.reviews} />
        </div>
      </Link>
      <SaveButton business={b} className="absolute right-3 top-3" />
    </li>
  );
}

export function CardGrid({ entries }: { entries: Entry[] }) {
  return (
    <ul className="grid gap-x-4 gap-y-7 tablet:grid-cols-2 desktop:grid-cols-3">
      {entries.map((e) => (
        <BusinessCard key={e.business.id} entry={e} />
      ))}
    </ul>
  );
}

export const Loading = () => <p className="rounded-3xl bg-canvas p-8 text-center text-sm text-muted">불러오는 중입니다.</p>;

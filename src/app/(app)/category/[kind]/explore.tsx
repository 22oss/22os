"use client";

import { useState } from "react";
import Link from "next/link";
import { bookingTimes, KINDS, ratingOf, type BusinessKind } from "@/domain/business";
import { openSlots } from "@/domain/ops";
import { Icon } from "@/ui/icons";
import { CardGrid, Loading, picksSeat } from "@/ui/shop";
import { usePlatform, type Entry } from "@/ui/store";

const chip = "inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-sm font-semibold";
const chipOn = "border-brand bg-brand text-white";
const chipOff = "border-line bg-surface text-ink";

/** 검색어의 낱말이 모두 가게 이름, 지역, 소개, 업종, 태그, 자리·담당자 이름 어딘가에 있는가 ("성수 창가") */
function matches({ business: b, ops }: Entry, query: string) {
  const hay = [b.name, b.area, b.intro, KINDS[b.kind].name, ...b.tags, ...ops.slots.filter((s) => !s.hidden).map((s) => s.name)].join(" ").toLowerCase();
  return query
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => hay.includes(word));
}

/** 오늘 남은 시간 중에 두 명이 앉을 자리가 있는 시각이 하나라도 있는가 */
const openToday = (e: Entry, now: number) =>
  bookingTimes(e.business.hours, now, now).some((t) => openSlots(e.ops, t, 2, KINDS[e.business.kind].turnMin, now) > 0);

/** 카테고리를 고르고, 검색어와 조건으로 좁혀 가며 가게를 찾는다 */
export function Explore({ kind: raw, initialQuery, initialNeeds = [] }: { kind: string; initialQuery: string; initialNeeds?: string[] }) {
  const { entries, now, categories } = usePlatform();
  const [query, setQuery] = useState(initialQuery);
  // 기본은 등록 순서. 평점·리뷰 순은 손님이 고를 때만 쓴다
  const [sort, setSort] = useState<"base" | "rating" | "reviews">("base");
  const [today, setToday] = useState(false);
  // 홈에서 "자리 지정"을 골라 왔으면 켜 둔다. 다른 조건(시간, 요청, 변경)은 지금 모든 가게가 맞춰 줘서 거르지 않는다.
  const [seat, setSeat] = useState(initialNeeds.includes("seat"));
  const [area, setArea] = useState("");
  // 업종이 여럿 묶인 카테고리(식당·카페의 음식점과 카페) 안에서 하나만 볼 때
  const [only, setOnly] = useState<BusinessKind | null>(null);

  // 주소의 카테고리 id로 찾는다. 예전 주소(/category/restaurant)는 그 업종이 든 카테고리로 잇는다.
  const kind = categories.find((c) => c.id === raw) ?? categories.find((c) => (c.kinds as string[]).includes(raw)) ?? null;
  if (!entries) return <Loading />;

  const inCategory = entries.filter((e) => !kind || kind.kinds.includes(e.business.kind));
  const parts = kind && kind.kinds.length > 1 ? kind.kinds : [];
  const part = only && parts.includes(only) ? only : null;
  const inKind = inCategory.filter((e) => !part || e.business.kind === part);
  const areas = [...new Set(inKind.map((e) => e.business.area).filter(Boolean))].sort();
  const shown = inKind
    .filter(
      (e) =>
        (!area || e.business.area === area) &&
        (!today || openToday(e, now)) &&
        (!seat || picksSeat(e)) &&
        matches(e, query),
    )
    .sort((a, b) => {
      if (sort === "base") return 0;
      const [ra, rb] = [ratingOf(a.reviews), ratingOf(b.reviews)];
      return sort === "rating" ? rb.avg - ra.avg || rb.count - ra.count : rb.count - ra.count || rb.avg - ra.avg;
    });

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-extrabold tracking-tight">{kind ? kind.name : "둘러보기"}</h1>

      <nav aria-label="카테고리" className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] tablet:mx-0 tablet:flex-wrap tablet:px-0">
        <Link href="/category/all" aria-current={kind ? undefined : "page"} className={`${chip} ${kind ? chipOff : chipOn}`}>
          전체
        </Link>
        {categories
          .filter((c) => c.kinds.length > 0)
          .map((c) => (
            <Link key={c.id} href={`/category/${c.id}`} aria-current={c === kind ? "page" : undefined} className={`${chip} ${c === kind ? chipOn : chipOff}`}>
              {c.name}
            </Link>
          ))}
      </nav>

      {parts.length > 0 && (
        <div role="group" aria-label={`${kind!.name} 안에서 고르기`} className="flex flex-wrap gap-2">
          {[null, ...parts].map((k) => (
            <button
              key={k ?? "all"}
              type="button"
              aria-pressed={k === part}
              onClick={() => {
                setOnly(k);
                // 지역 목록이 달라지므로 고른 지역은 푼다
                setArea("");
              }}
              className={`${chip} ${k === part ? "border-brand bg-brand-soft text-brand" : chipOff}`}
            >
              {k ? KINDS[k].name : `${kind!.name} 전체`}
              <span className="text-xs font-medium tabular-nums opacity-70">{inCategory.filter((e) => !k || e.business.kind === k).length}</span>
            </button>
          ))}
        </div>
      )}

      <label className="flex items-center gap-2 rounded-2xl border border-line bg-surface px-4 focus-within:border-brand">
        <Icon name="search" className="size-5 shrink-0 text-muted" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="가게 찾기"
          placeholder="가게 이름, 지역, 메뉴"
          className="min-h-12 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-gray-400"
        />
      </label>

      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="정렬과 조건">
        <button type="button" aria-pressed={sort === "base"} onClick={() => setSort("base")} className={`${chip} ${sort === "base" ? chipOn : chipOff}`}>
          기본 순
        </button>
        <button type="button" aria-pressed={sort === "rating"} onClick={() => setSort("rating")} className={`${chip} ${sort === "rating" ? chipOn : chipOff}`}>
          평점 높은 순
        </button>
        <button type="button" aria-pressed={sort === "reviews"} onClick={() => setSort("reviews")} className={`${chip} ${sort === "reviews" ? chipOn : chipOff}`}>
          리뷰 많은 순
        </button>
        <button
          type="button"
          aria-pressed={today}
          onClick={() => setToday(!today)}
          className={`${chip} ${today ? "border-brand bg-brand-soft text-brand" : chipOff}`}
        >
          <Icon name="clock" className="size-4" />
          오늘 예약 가능
        </button>
        <button
          type="button"
          aria-pressed={seat}
          onClick={() => setSeat(!seat)}
          className={`${chip} ${seat ? "border-brand bg-brand-soft text-brand" : chipOff}`}
        >
          <Icon name="grid" className="size-4" />
          자리 지정 가능
        </button>
        {areas.length > 1 && (
          <label className={`${chip} ${area ? "border-brand bg-brand-soft text-brand" : chipOff}`}>
            <Icon name="pin" className="size-4" />
            <span className="sr-only">지역</span>
            <select value={area} onChange={(e) => setArea(e.target.value)} className="min-h-10 bg-transparent font-semibold outline-none">
              <option value="">모든 지역</option>
              {areas.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      <p className="text-sm text-muted" role="status">
        {shown.length}곳
      </p>
      {shown.length > 0 ? (
        <CardGrid entries={shown} />
      ) : (
        <div className="flex flex-col items-center gap-3 rounded-2xl bg-surface p-8 text-center">
          <p className="font-semibold">조건에 맞는 곳이 없습니다.</p>
          <p className="text-sm text-muted">검색어를 줄이거나 조건을 풀어 보세요.</p>
          <button
            type="button"
            className={`${chip} ${chipOff}`}
            onClick={() => {
              setQuery("");
              setToday(false);
              setSeat(false);
              setArea("");
              setOnly(null);
            }}
          >
            조건 모두 풀기
          </button>
        </div>
      )}
    </div>
  );
}

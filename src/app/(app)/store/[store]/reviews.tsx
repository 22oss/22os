"use client";

import { ratingOf } from "@/domain/business";
import { monthDay } from "@/ui/format";
import { Stars } from "@/ui/shop";
import type { Entry } from "@/ui/store";

/** 손님들이 남긴 평가. 로고의 말풍선처럼 한 사람의 말로 보여 준다. */
export function Reviews({ entry }: { entry: Entry }) {
  const { avg, count } = ratingOf(entry.reviews);
  return (
    <section aria-labelledby="reviews-title" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <h2 id="reviews-title" className="text-lg font-bold">
          리뷰 {count}
        </h2>
        {count > 0 && (
          <span className="inline-flex items-center gap-1.5">
            <Stars value={avg} />
            <b className="tabular-nums">{avg.toFixed(1)}</b>
          </span>
        )}
      </div>
      {count === 0 ? (
        <p className="rounded-2xl bg-white p-6 text-center text-sm text-muted">아직 리뷰가 없습니다.</p>
      ) : (
        <ul className="grid gap-4 tablet:grid-cols-2">
          {entry.reviews.map((r) => (
            <li key={r.id} className="flex flex-col gap-1.5">
              <div className="flex flex-col gap-1.5 rounded-2xl rounded-bl-sm border border-line bg-white p-4">
                <Stars value={r.rating} />
                <p className="break-words text-sm leading-relaxed">{r.text}</p>
              </div>
              <p className="flex gap-2 pl-1 text-xs text-muted">
                <span className="font-semibold text-ink">{r.name}</span>
                <span>{monthDay(r.createdAt)}</span>
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

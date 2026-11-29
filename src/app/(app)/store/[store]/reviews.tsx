"use client";

import { useState } from "react";
import { ratingOf, REVIEW_SORTS, sortReviews, type ReviewSort } from "@/domain/business";
import * as cls from "@/ui/classes";
import { monthDay } from "@/ui/format";
import { Icon } from "@/ui/icons";
import { Stars } from "@/ui/shop";
import { addReview, type Entry } from "@/ui/store";

const WORDS = ["", "별로예요", "아쉬워요", "괜찮아요", "좋아요", "아주 좋아요"];

function ReviewForm({ businessId, onDone }: { businessId: string; onDone: () => void }) {
  const [rating, setRating] = useState(0);
  return (
    <form
      className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        if (addReview(businessId, String(f.get("name") ?? ""), rating, String(f.get("text") ?? ""))) onDone();
      }}
    >
      <div className="flex flex-wrap items-center gap-3">
        <div role="radiogroup" aria-label="별점" className="flex">
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n}점`} onClick={() => setRating(n)} className="grid size-11 place-items-center">
              <Icon name="star" className={`size-8 ${n <= rating ? "fill-star text-star" : "fill-gray-200 text-gray-200"}`} />
            </button>
          ))}
        </div>
        <span className="text-sm font-semibold">{WORDS[rating] || "별점을 골라 주세요"}</span>
      </div>
      <label className="flex flex-col gap-1 text-sm">
        <span className="text-muted">어땠나요</span>
        <textarea name="text" required rows={3} maxLength={300} placeholder="예약한 시간에 자리가 준비돼 있었는지, 요청을 잘 챙겨 줬는지 적어 주세요." className={`${cls.field} py-2.5`} />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        <span className="text-muted">이름 (선택)</span>
        <input name="name" maxLength={20} className={cls.field} />
      </label>
      <div className="flex justify-end gap-2">
        <button type="button" className={cls.plain} onClick={onDone}>
          닫기
        </button>
        <button type="submit" className={cls.primary}>
          리뷰 등록
        </button>
      </div>
    </form>
  );
}

/** 손님들이 남긴 평가. 로고의 말풍선처럼 한 사람의 말로 보여 준다. */
export function Reviews({ entry }: { entry: Entry }) {
  const [writing, setWriting] = useState(false);
  const [sort, setSort] = useState<ReviewSort>("new");
  const { avg, count } = ratingOf(entry.reviews);
  return (
    <section id="reviews" aria-labelledby="reviews-title" className="flex flex-col gap-4">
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
        <span className="ml-auto flex items-center gap-2">
          {count > 1 && (
            <select aria-label="리뷰 정렬" value={sort} onChange={(e) => setSort(e.target.value as ReviewSort)} className={`${cls.field} w-auto font-semibold`}>
              {Object.entries(REVIEW_SORTS).map(([key, text]) => (
                <option key={key} value={key}>
                  {text}
                </option>
              ))}
            </select>
          )}
          {!writing && (
            <button type="button" className={`${cls.plain} shrink-0 whitespace-nowrap`} onClick={() => setWriting(true)}>
              리뷰 쓰기
            </button>
          )}
        </span>
      </div>
      {writing && <ReviewForm businessId={entry.business.id} onDone={() => setWriting(false)} />}
      {count === 0 ? (
        <p className="rounded-2xl bg-surface p-6 text-center text-sm text-muted">아직 리뷰가 없습니다. 다녀오셨다면 첫 리뷰를 남겨 주세요.</p>
      ) : (
        <ul className={`grid gap-4 tablet:grid-cols-2 ${cls.scroll}`}>
          {sortReviews(entry.reviews, sort).map((r) => (
            <li key={r.id} className="flex flex-col gap-1.5">
              <div className="flex flex-col gap-1.5 rounded-3xl rounded-bl-md bg-canvas p-4">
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

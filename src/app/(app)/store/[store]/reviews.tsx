"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ratingOf, REVIEW_SORTS, sortReviews, type Review, type ReviewSort } from "@/domain/business";
import { checkPhotoPick, PHOTO } from "@/domain/photo";
import * as cls from "@/ui/classes";
import { monthDay } from "@/ui/format";
import { Icon } from "@/ui/icons";
import { photoSrc, Thumb } from "@/ui/photo";
import { Stars } from "@/ui/shop";
import { addReview, HAS_DB, removeReview, say, usePlatform, type Entry } from "@/ui/store";

const WORDS = ["", "별로예요", "아쉬워요", "괜찮아요", "좋아요", "아주 좋아요"];

type Picked = { file: File; url: string };

/** 리뷰에 붙일 사진 고르기. 고른 것을 작게 보여 주고 하나씩 뺄 수 있다. */
function PhotoPicker({ picked, onChange }: { picked: Picked[]; onChange: (next: Picked[]) => void }) {
  const urls = useRef(new Set<string>());
  // 화면을 떠날 때 미리 보기 주소를 돌려준다
  useEffect(() => {
    const made = urls.current;
    return () => made.forEach((u) => URL.revokeObjectURL(u));
  }, []);
  const drop = (p: Picked) => {
    URL.revokeObjectURL(p.url);
    urls.current.delete(p.url);
    onChange(picked.filter((x) => x !== p));
  };

  return (
    <div className="flex flex-col gap-2 text-sm">
      <span className="text-muted">
        사진 (선택, {PHOTO.perReview}장까지)
      </span>
      <div className="flex flex-wrap gap-2">
        {picked.map((p) => (
          <span key={p.url} className="relative">
            <Image src={p.url} alt="올릴 사진" width={80} height={80} unoptimized className="size-20 rounded-xl object-cover" />
            <button type="button" aria-label="이 사진 빼기" onClick={() => drop(p)} className="absolute -right-2 -top-2 grid size-11 place-items-center">
              <span aria-hidden="true" className="grid size-6 place-items-center rounded-full bg-ink text-xs font-bold text-surface">
                ✕
              </span>
            </button>
          </span>
        ))}
        {picked.length < PHOTO.perReview && (
          <label className="grid size-20 cursor-pointer place-items-center rounded-xl border border-dashed border-line text-center text-xs font-semibold text-muted hover:bg-canvas">
            사진 고르기
            <input
              type="file"
              accept="image/*"
              multiple
              className="sr-only"
              onChange={(e) => {
                const files = Array.from(e.target.files ?? []);
                e.target.value = "";
                const bad = checkPhotoPick([...picked.map((p) => p.file), ...files], PHOTO.perReview);
                if (bad) return say(bad, true);
                const added = files.map((file) => ({ file, url: URL.createObjectURL(file) }));
                added.forEach((p) => urls.current.add(p.url));
                onChange([...picked, ...added]);
              }}
            />
          </label>
        )}
      </div>
    </div>
  );
}

function ReviewForm({ businessId, onDone }: { businessId: string; onDone: () => void }) {
  const { account } = usePlatform();
  const [rating, setRating] = useState(0);
  const [picked, setPicked] = useState<Picked[]>([]);
  const [busy, setBusy] = useState(false);

  // DB를 쓰는 빌드에서는 로그인한 손님만 리뷰를 쓴다(사진을 아무나 올리지 못하게)
  if (HAS_DB && !account)
    return (
      <div className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4">
        <p className="font-semibold">리뷰는 로그인한 손님만 쓸 수 있습니다.</p>
        <p className="text-sm text-muted">마이 탭에서 로그인하고 돌아오면 별점과 글, 사진을 남길 수 있습니다.</p>
        <div className="flex justify-end gap-2">
          <button type="button" className={cls.plain} onClick={onDone}>
            닫기
          </button>
          <Link href="/my" className={`${cls.primary} inline-flex items-center`}>
            로그인하러 가기
          </Link>
        </div>
      </div>
    );

  return (
    <form
      className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4"
      onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        setBusy(true);
        const ok = await addReview(businessId, String(f.get("name") ?? ""), rating, String(f.get("text") ?? ""), picked.map((p) => p.file));
        setBusy(false);
        if (ok) onDone();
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
      {HAS_DB && <PhotoPicker picked={picked} onChange={setPicked} />}
      <label className="flex flex-col gap-1 text-sm">
        <span className="text-muted">이름 (선택)</span>
        <input name="name" maxLength={20} placeholder={account?.name} className={cls.field} />
      </label>
      <div className="flex justify-end gap-2">
        <button type="button" className={cls.plain} onClick={onDone}>
          닫기
        </button>
        <button type="submit" className={`${cls.primary} disabled:opacity-60`} disabled={busy}>
          {busy ? (picked.length ? "사진을 올리는 중" : "등록하는 중") : "리뷰 등록"}
        </button>
      </div>
    </form>
  );
}

/** 쓴 사람과 총관리자에게만 보이는 지우기. 잘못 누르지 않게 한 번 더 누르면 지운다. */
function RemoveReview({ businessId, review }: { businessId: string; review: Review }) {
  const [armed, setArmed] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), 4000);
    return () => clearTimeout(t);
  }, [armed]);
  return (
    <button
      type="button"
      disabled={busy}
      className={`-my-3 ml-auto min-h-11 px-2 font-semibold underline underline-offset-2 ${armed ? "text-red-700" : ""}`}
      onClick={async () => {
        if (!armed) return setArmed(true);
        setBusy(true);
        await removeReview(businessId, review);
        setBusy(false);
      }}
    >
      {armed ? "정말 지우기" : "지우기"}
    </button>
  );
}

/** 손님들이 남긴 평가. 로고의 말풍선처럼 한 사람의 말로 보여 준다. */
export function Reviews({ entry }: { entry: Entry }) {
  const { account, session } = usePlatform();
  const [writing, setWriting] = useState(false);
  const [sort, setSort] = useState<ReviewSort>("new");
  const { avg, count } = ratingOf(entry.reviews);
  const superUser = session?.account === true && session.role === "super";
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
                {r.photos && (
                  <div className="mt-1 flex flex-wrap gap-2">
                    {r.photos.map((p, i) => (
                      <a key={p} href={photoSrc(p)} target="_blank" rel="noopener noreferrer" aria-label={`${r.name}의 리뷰 사진 ${i + 1} 크게 보기`}>
                        <Thumb path={p} alt="" className="size-20" />
                      </a>
                    ))}
                  </div>
                )}
              </div>
              <p className="flex items-center gap-2 pl-1 text-xs text-muted">
                <span className="font-semibold text-ink">{r.name}</span>
                <span>{monthDay(r.createdAt)}</span>
                {((account && r.userId === account.id) || superUser) && <RemoveReview businessId={entry.business.id} review={r} />}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

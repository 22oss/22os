"use client";

import { useState } from "react";
import { ratingOf } from "@/domain/business";
import type { ReviewInsight } from "@/domain/insight";
import { summarize } from "@/domain/summary";
import * as cls from "@/ui/classes";
import Link from "next/link";
import { fromNow, monthDay, weekday, won } from "@/ui/format";
import { useOps, usePlatform } from "@/ui/store";

function Tile({ label, value, sub, alert = false }: { label: string; value: string; sub?: string; alert?: boolean }) {
  return (
    <div className={`${cls.card} flex flex-col gap-1`}>
      <dt className="text-sm text-muted">{label}</dt>
      <dd className={`text-2xl font-extrabold tabular-nums tracking-tight ${alert ? "text-red-700" : ""}`}>{value}</dd>
      {sub && <dd className="text-xs text-muted">{sub}</dd>}
    </div>
  );
}

const INSIGHT_ERROR: Record<string, string> = {
  not_configured: "AI 분석을 쓰려면 서버에 Claude API 키를 넣어야 합니다.",
  no_reviews: "분석할 리뷰가 아직 없습니다.",
  busy: "요청이 몰려 있습니다. 잠시 뒤에 다시 눌러 주세요.",
  declined: "이 리뷰들은 분석하지 못했습니다.",
};

type InsightState = { status: "idle" | "loading" } | { status: "done"; insight: ReviewInsight; count: number; light: boolean } | { status: "error"; text: string };

/** 저장된 리뷰를 AI가 읽고 요약과 개선점을 정리한다. 사장님이 누를 때만 부른다. */
function Insight({ businessId }: { businessId: string }) {
  const [state, setState] = useState<InsightState>({ status: "idle" });

  const run = async () => {
    setState({ status: "loading" });
    try {
      const res = await fetch("/api/reviews/insight", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ businessId }) });
      const data: { insight?: ReviewInsight; count?: number; light?: boolean; error?: string } = await res.json();
      if (res.ok && data.insight) setState({ status: "done", insight: data.insight, count: data.count ?? 0, light: data.light === true });
      else setState({ status: "error", text: INSIGHT_ERROR[data.error ?? ""] ?? "분석하지 못했습니다. 잠시 뒤에 다시 시도해 주세요." });
    } catch {
      setState({ status: "error", text: "분석하지 못했습니다. 연결을 확인하고 다시 시도해 주세요." });
    }
  };

  return (
    <section aria-labelledby="sum-insight" className={`${cls.card} flex flex-col gap-3`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id="sum-insight" className="text-lg font-bold">
            리뷰 분석
          </h2>
          <p className="text-sm text-muted">저장된 리뷰를 AI가 읽고, 손님이 좋게 본 점과 고칠 점을 정리합니다.</p>
        </div>
        <button type="button" className={`${cls.primary} shrink-0 disabled:bg-gray-300`} disabled={state.status === "loading"} onClick={run}>
          {state.status === "loading" ? "분석하는 중" : state.status === "done" ? "다시 분석하기" : "리뷰 분석하기"}
        </button>
      </div>

      <div role="status" className="flex flex-col gap-3">
        {state.status === "loading" && <p className="rounded-xl bg-canvas p-4 text-center text-sm text-muted">리뷰를 읽고 있습니다. 30초쯤 걸릴 수 있습니다.</p>}
        {state.status === "error" && <p className="rounded-xl bg-red-50 p-4 text-sm font-semibold text-red-700">{state.text}</p>}
        {state.status === "done" && (
          <>
            <p className="leading-relaxed">{state.insight.summary}</p>
            <div className="grid gap-3 tablet:grid-cols-2">
              <div className="rounded-xl bg-brand-soft p-4">
                <h3 className="text-sm font-bold text-brand">손님이 좋게 본 점</h3>
                {state.insight.strengths.length === 0 ? (
                  <p className="mt-2 text-sm text-muted">리뷰에서 뚜렷하게 보이는 것이 없습니다.</p>
                ) : (
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
                    {state.insight.strengths.map((x) => (
                      <li key={x}>{x}</li>
                    ))}
                  </ul>
                )}
              </div>
              <div className="rounded-xl bg-canvas p-4">
                <h3 className="text-sm font-bold">고칠 점</h3>
                {state.insight.improvements.length === 0 ? (
                  <p className="mt-2 text-sm text-muted">리뷰에 아쉬워한 점이 없습니다.</p>
                ) : (
                  <ul className="mt-2 space-y-2 text-sm">
                    {state.insight.improvements.map((x) => (
                      <li key={x.issue}>
                        <p className="font-semibold">{x.issue}</p>
                        <p className="text-muted">{x.action}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
            <p className="text-xs text-muted">
              저장된 리뷰 {state.count}개를 읽고 AI가 쓴 내용입니다. 틀릴 수 있으니 리뷰 원문과 함께 보세요.
              {state.light && " 오늘의 정밀 분석 횟수를 다 써서 간단한 모델이 정리했습니다."}
            </p>
          </>
        )}
      </div>
    </section>
  );
}

/** 결산: 결제는 없지만, 예약이 몇 건 몇 명 들어왔고 어떻게 끝났는지를 한 화면에서 본다 */
export function SummaryBoard() {
  const { ops, business, labels, now } = useOps();
  const { entries } = usePlatform();
  if (!ops || !business) return null;

  const s = summarize(ops, now);
  const rating = ratingOf(entries?.find((e) => e.business.id === business.id)?.reviews ?? []);
  const most = Math.max(1, ...s.upcoming.map((d) => d.people));
  const week = s.upcoming.reduce((sum, d) => ({ count: sum.count + d.count, people: sum.people + d.people }), { count: 0, people: 0 });
  const use = s.slots.total ? Math.round((s.slots.occupied / s.slots.total) * 100) : 0;

  return (
    <div className="flex flex-col gap-4">
      <section aria-labelledby="sum-today" className="flex flex-col gap-3">
        <h2 id="sum-today" className="text-lg font-bold">
          오늘 {monthDay(now)}
        </h2>
        <dl className="grid grid-cols-2 gap-3 tablet:grid-cols-3 desktop:grid-cols-6">
          <Tile label="예약" value={`${s.today.reserved.count}건`} sub={`${s.today.reserved.people}명`} />
          <Tile label="다녀간 손님" value={`${s.today.came.count}건`} sub={`${s.today.came.people}명 (이용 중 포함)`} />
          <Tile label="아직 안 온 예약" value={`${s.today.waiting.count}건`} sub={`${s.today.waiting.people}명`} />
          <Tile label="현장 방문" value={`${s.today.walkIn.count}건`} sub={`${s.today.walkIn.people}명`} />
          <Tile label="노쇼" value={`${s.today.noShow}건`} alert={s.today.noShow > 0} />
          <Tile label="취소" value={`${s.today.canceled}건`} />
        </dl>
      </section>

      <section aria-labelledby="sum-now" className="flex flex-col gap-3">
        <h2 id="sum-now" className="text-lg font-bold">
          지금
        </h2>
        <dl className="grid grid-cols-2 gap-3 desktop:grid-cols-4">
          <Tile label={`이용 중인 ${labels.slot}`} value={`${s.slots.occupied}/${s.slots.total}`} sub={`가동률 ${use}%, 예약 홀드 ${s.slots.held}`} />
          <Tile label={`끝나지 않은 ${labels.request}`} value={`${s.requests.open}건`} sub={`보류 ${s.requests.deferred}건`} />
          <Tile label="지연" value={`${s.requests.delayed}건`} alert={s.requests.delayed > 0} />
          <Tile label={`이용 불가 ${labels.slot}`} value={`${s.slots.blocked}`} />
        </dl>
      </section>

      {s.late.length > 0 && (
        <section aria-labelledby="sum-late" className={`${cls.card} flex flex-col gap-3 border-red-200`}>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="sum-late" className="text-lg font-bold text-red-700">
              지연된 {labels.request} {s.late.length}건
            </h2>
            <Link href={`/admin/${business.id}/requests`} className="text-sm font-semibold text-muted underline underline-offset-4">
              {labels.request} 목록에서 처리하기
            </Link>
          </div>
          <ul className="divide-y divide-line">
            {s.late.map((r) => (
              <li key={r.id} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-2 text-sm">
                <span className="min-w-0 break-words">
                  {r.slot && <b className="mr-2">{r.slot}</b>}
                  {r.text}
                </span>
                <span className="shrink-0 font-semibold tabular-nums text-red-700">
                  {r.started ? "시작한 지" : "접수한 지"} {fromNow(now, r.since)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="sum-week" className={`${cls.card} flex flex-col gap-3`}>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="sum-week" className="text-lg font-bold">
            다가오는 7일의 예약 인원
          </h2>
          <p className="text-sm text-muted tabular-nums">
            모두 {week.count}건, {week.people}명
          </p>
        </div>
        <table className="w-full border-separate border-spacing-y-1.5 text-sm">
          <thead className="sr-only">
            <tr>
              <th>날짜</th>
              <th>예약 인원</th>
              <th>건수</th>
            </tr>
          </thead>
          <tbody>
            {s.upcoming.map((d, i) => (
              <tr key={d.day}>
                <th scope="row" className="w-24 whitespace-nowrap pr-3 text-left font-medium">
                  {i === 0 ? "오늘" : i === 1 ? "내일" : `${monthDay(d.day)} (${weekday(d.day)})`}
                </th>
                <td className="w-full">
                  <div className="flex items-center gap-2" title={`${monthDay(d.day)}: ${d.count}건, ${d.people}명`}>
                    {/* 막대 길이는 인원. 가장 많은 날이 꽉 찬다. */}
                    <span className="h-3 rounded-r bg-brand" style={{ width: `${(d.people / most) * 100}%`, minWidth: d.people ? 4 : 0 }} />
                    <span className="shrink-0 font-semibold tabular-nums">{d.people}명</span>
                  </div>
                </td>
                <td className="whitespace-nowrap pl-3 text-right text-muted tabular-nums">{d.count}건</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <div className="grid gap-4 desktop:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <section aria-labelledby="sum-menu" className={`${cls.card} flex flex-col gap-3`}>
          <div>
            <h2 id="sum-menu" className="text-lg font-bold">
              손님이 미리 고른 {labels.menu}
            </h2>
            <p className="text-sm text-muted">다가오는 7일의 예약 기준입니다. 결제된 금액이 아니라 예약 당시 가격으로 셈한 예상 금액입니다.</p>
          </div>
          {s.orders.lines.length === 0 ? (
            <p className="rounded-xl bg-canvas p-6 text-center text-sm text-muted">아직 미리 고른 것이 없습니다.</p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-muted">
                  <th className="pb-2 font-medium">이름</th>
                  <th className="pb-2 text-right font-medium">수량</th>
                  <th className="pb-2 text-right font-medium">예상 금액</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {s.orders.lines.map((l) => (
                  <tr key={l.name}>
                    <td className="py-2 font-semibold">{l.name}</td>
                    <td className="py-2 text-right tabular-nums">{l.qty}</td>
                    <td className="py-2 text-right tabular-nums">{won(l.amount)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t border-ink font-bold">
                  <td className="pt-2">합계</td>
                  <td className="pt-2 text-right tabular-nums">{s.orders.lines.reduce((sum, l) => sum + l.qty, 0)}</td>
                  <td className="pt-2 text-right tabular-nums">{won(s.orders.total)}</td>
                </tr>
              </tfoot>
            </table>
          )}
        </section>

        <dl>
          <Tile
            label="손님 평점"
            value={rating.count ? rating.avg.toFixed(1) : "-"}
            sub={rating.count ? `리뷰 ${rating.count}개` : "아직 리뷰가 없습니다"}
          />
        </dl>
      </div>

      <Insight businessId={business.id} />
    </div>
  );
}

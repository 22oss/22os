"use client";

import { ratingOf } from "@/domain/business";
import { summarize } from "@/domain/summary";
import * as cls from "@/ui/classes";
import { monthDay, weekday, won } from "@/ui/format";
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
    </div>
  );
}

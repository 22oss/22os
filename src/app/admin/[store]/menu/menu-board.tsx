"use client";

import * as cls from "@/ui/classes";
import { won } from "@/ui/format";
import { canDo, KINDS } from "@/domain/business";
import { menuRanks, menuSales } from "@/domain/summary";
import { PopularBadge } from "@/ui/shop";
import { addMenuItem, removeMenuItem, togglePopular, toggleService, useOps } from "@/ui/store";

/** 업체가 메뉴를 미리 올려 둔다. 올린 메뉴는 손님의 가게 페이지와 예약 화면에 나온다. */
export function MenuBoard() {
  const { business, ops, labels } = useOps();
  if (!business) return null;
  // 사람을 고르는 업종에서는 사람마다 하는 것이 다를 수 있다
  const people = KINDS[business.kind].booking === "person" ? (ops?.slots ?? []) : [];
  // 손님 화면에 보이는 인기 순위와 같은 계산이다
  const sales = menuSales(business.menu, ops?.visits ?? []);
  const ranks = menuRanks(business.menu, ops?.visits ?? []);

  return (
    <div className="flex flex-col gap-4">
      <section className={`${cls.card} flex flex-col gap-3`}>
        <div>
          <h2 className="text-lg font-bold">{labels.menu}</h2>
          <p className="text-sm text-muted">여기에 올린 것이 손님의 가게 페이지에 보이고, 손님이 예약하면서 미리 고를 수 있습니다.</p>
          <p className="text-sm text-muted">많이 팔린 순서로 3위까지는 &ldquo;인기 1위&rdquo;처럼 순위가 저절로 붙습니다. 순위와 상관없이 알리고 싶은 것은 &ldquo;인기 표시&rdquo;를 켜세요.</p>
        </div>
        <form
          className="grid gap-3 rounded-xl bg-canvas p-3 tablet:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,2fr)_auto] tablet:items-end"
          onSubmit={(e) => {
            e.preventDefault();
            const form = e.currentTarget;
            const f = new FormData(form);
            if (addMenuItem(business.id, String(f.get("name") ?? ""), Number(f.get("price")), String(f.get("note") ?? ""))) form.reset();
          }}
        >
          <label className="flex flex-col gap-1 text-sm">
            <span className="text-muted">이름</span>
            <input name="name" required maxLength={30} className={cls.field} />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            <span className="text-muted">가격 (원)</span>
            <input name="price" type="number" inputMode="numeric" min={0} step={100} defaultValue={0} required className={cls.field} />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            <span className="text-muted">설명 (선택)</span>
            <input name="note" maxLength={40} placeholder="예: 1인분" className={cls.field} />
          </label>
          <button type="submit" className={cls.primary}>
            올리기
          </button>
        </form>
      </section>

      {business.menu.length === 0 ? (
        <p className={`${cls.card} p-8 text-center text-sm text-muted`}>아직 올린 것이 없습니다. 위에서 이름과 가격을 넣어 올리세요.</p>
      ) : (
        <ul className={`${cls.card} divide-y divide-line p-0`}>
          {business.menu.map((m) => (
            <li key={m.id} className="flex items-center justify-between gap-3 px-4 py-3">
              <div className="min-w-0">
                <p className="font-semibold">
                  {m.name}
                  <PopularBadge rank={ranks[m.id]} popular={m.popular} />
                </p>
                <p className="text-sm text-muted">
                  {m.note && `${m.note} · `}판매 {sales[m.id].toLocaleString("ko-KR")}
                </p>
                {people.length > 0 && !people.some((s) => canDo(m, s.id)) && <p className="text-sm font-semibold text-red-700">하는 사람이 없어 손님이 고를 수 없습니다.</p>}
              </div>
              <div className="flex shrink-0 items-center gap-3">
                <span className="font-semibold tabular-nums">{won(m.price)}</span>
                <button type="button" aria-pressed={!!m.popular} aria-label={`${m.name} 인기 표시`} className={m.popular ? cls.primary : cls.plain} onClick={() => togglePopular(business.id, m.id)}>
                  {m.popular ? "인기 표시 중" : "인기 표시"}
                </button>
                <button type="button" className={cls.danger} aria-label={`${m.name} 내리기`} onClick={() => removeMenuItem(business.id, m.id)}>
                  내리기
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {people.length > 0 && business.menu.length > 0 && (
        <section aria-labelledby="by-person" className={`${cls.card} flex flex-col gap-4`}>
          <div>
            <h2 id="by-person" className="text-lg font-bold">
              {labels.slot}별 {labels.menu}
            </h2>
            <p className="text-sm text-muted">
              사람마다 하는 것을 눌러 켜고 끕니다. 손님은 고른 사람이 하는 것만 예약할 수 있습니다. 새로 올린 것은 모두가 하는 것으로 시작합니다.
            </p>
          </div>
          <ul className="flex flex-col gap-4">
            {people.map((s) => (
              <li key={s.id} className="flex flex-col gap-2">
                <p className="font-semibold">{s.name}</p>
                <div role="group" aria-label={`${s.name}이(가) 하는 ${labels.menu}`} className="flex flex-wrap gap-2">
                  {business.menu.map((m) => {
                    const on = canDo(m, s.id);
                    return (
                      <button
                        key={m.id}
                        type="button"
                        aria-pressed={on}
                        onClick={() => toggleService(business.id, m.id, s.id)}
                        className={`min-h-11 rounded-full border px-4 text-sm font-semibold ${on ? "border-brand bg-brand text-white" : "border-line bg-surface text-muted line-through"}`}
                      >
                        {m.name}
                      </button>
                    );
                  })}
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

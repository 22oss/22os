"use client";

import * as cls from "@/ui/classes";
import { won } from "@/ui/format";
import { addMenuItem, removeMenuItem, useOps } from "@/ui/store";

/** 업체가 메뉴를 미리 올려 둔다. 올린 메뉴는 손님의 가게 페이지와 예약 화면에 나온다. */
export function MenuBoard() {
  const { business, labels } = useOps();
  if (!business) return null;

  return (
    <div className="flex flex-col gap-4">
      <section className={`${cls.card} flex flex-col gap-3`}>
        <div>
          <h2 className="text-lg font-bold">{labels.menu}</h2>
          <p className="text-sm text-muted">여기에 올린 것이 손님의 가게 페이지에 보이고, 손님이 예약하면서 미리 고를 수 있습니다.</p>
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
                <p className="font-semibold">{m.name}</p>
                {m.note && <p className="text-sm text-muted">{m.note}</p>}
              </div>
              <div className="flex shrink-0 items-center gap-3">
                <span className="font-semibold tabular-nums">{won(m.price)}</span>
                <button type="button" className={cls.danger} aria-label={`${m.name} 내리기`} onClick={() => removeMenuItem(business.id, m.id)}>
                  내리기
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

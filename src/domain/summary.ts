// 결산: 결제는 없지만, 예약이 몇 건 몇 명 들어왔고 어떻게 끝났는지를 센다.
import { dayStart, ratingOf, type Business, type MenuItem, type Review } from "./business.ts";
import { isDelayed, type Ops, type Visit } from "./ops.ts";

const DAY = 24 * 3_600_000;
const tally = (list: Visit[]) => ({ count: list.length, people: list.reduce((sum, v) => sum + v.partySize, 0) });
/** 취소나 노쇼로 끝나지 않은 방문 */
const alive = (v: Visit) => v.status !== "canceled" && v.status !== "no_show";

/** 그 메뉴가 팔린 수량: 지금까지의 판매량에, 취소·노쇼가 아닌 예약에서 손님이 미리 고른 수량을 더한다 */
export function menuSales(menu: MenuItem[], visits: Visit[]): Record<string, number> {
  const ordered = new Map<string, number>();
  for (const v of visits) if (alive(v)) for (const line of v.order ?? []) ordered.set(line.name, (ordered.get(line.name) ?? 0) + line.qty);
  return Object.fromEntries(menu.map((m) => [m.id, (m.sold ?? 0) + (ordered.get(m.name) ?? 0)]));
}

/** 판매량이 많은 순서로 3위까지의 순위(메뉴 id → 1, 2, 3). 하나도 팔리지 않은 것은 순위에 넣지 않고, 수량이 같으면 메뉴에 올린 순서를 따른다. */
export function menuRanks(menu: MenuItem[], visits: Visit[]): Record<string, number> {
  const sales = menuSales(menu, visits);
  const top = menu.filter((m) => sales[m.id] > 0).sort((a, b) => sales[b.id] - sales[a.id]);
  return Object.fromEntries(top.slice(0, 3).map((m, i) => [m.id, i + 1]));
}

export function summarize(ops: Ops, now: number) {
  const today = dayStart(now);
  const dayOf = (v: Visit) => dayStart(v.scheduledAt ?? v.arrivedAt ?? 0);
  const todays = ops.visits.filter((v) => dayOf(v) === today);
  const booked = (v: Visit) => v.source === "reservation";

  // 오늘부터 7일 동안 날짜별로 살아 있는 예약
  const upcoming = Array.from({ length: 7 }, (_, i) => {
    const day = today + i * DAY;
    return { day, ...tally(ops.visits.filter((v) => booked(v) && alive(v) && dayOf(v) === day)) };
  });

  // 같은 7일 동안 손님이 미리 고른 메뉴. 결제된 금액이 아니라 예약 당시 가격으로 셈한 예상 금액이다.
  const lines = new Map<string, { name: string; qty: number; amount: number }>();
  for (const v of ops.visits) {
    if (!alive(v) || dayOf(v) < today || dayOf(v) >= today + 7 * DAY) continue;
    for (const line of v.order ?? []) {
      const sum = lines.get(line.name) ?? { name: line.name, qty: 0, amount: 0 };
      sum.qty += line.qty;
      sum.amount += line.qty * (line.price ?? 0);
      lines.set(line.name, sum);
    }
  }
  const orderLines = [...lines.values()].sort((a, b) => b.qty - a.qty);
  const open = ops.requests.filter((r) => r.status === "received" || r.status === "in_progress");
  // 지연된 요청. 오래 기다린 것부터. since는 지금 단계에 들어선 시각이다(접수됨이면 접수, 진행 중이면 시작).
  const late = open
    .filter((r) => isDelayed(r, now))
    .map((r) => ({
      id: r.id,
      text: r.text,
      slot: ops.slots.find((s) => s.id === r.slotId)?.name ?? null,
      started: r.status === "in_progress",
      since: r.status === "in_progress" ? (r.startedAt ?? r.createdAt) : r.createdAt,
    }))
    .sort((a, b) => a.since - b.since);

  return {
    today: {
      /** 취소를 뺀 오늘 예약 */
      reserved: tally(todays.filter((v) => booked(v) && v.status !== "canceled")),
      /** 도착했거나 이용 중이거나 다녀간 손님 (예약과 현장 방문 모두) */
      came: tally(todays.filter((v) => v.status === "arrived" || v.status === "seated" || v.status === "left")),
      /** 아직 오지 않은 예약 */
      waiting: tally(todays.filter((v) => v.status === "expected" || v.status === "late")),
      walkIn: tally(todays.filter((v) => v.source === "walk_in")),
      noShow: todays.filter((v) => v.status === "no_show").length,
      canceled: todays.filter((v) => v.status === "canceled").length,
    },
    upcoming,
    slots: {
      total: ops.slots.length,
      occupied: ops.slots.filter((s) => s.status === "occupied").length,
      held: ops.slots.filter((s) => s.status === "held").length,
      blocked: ops.slots.filter((s) => s.status === "blocked").length,
    },
    requests: {
      open: open.length,
      deferred: open.filter((r) => r.deferred).length,
      delayed: open.filter((r) => isDelayed(r, now)).length,
    },
    late,
    orders: { lines: orderLines, total: orderLines.reduce((sum, l) => sum + l.amount, 0) },
  };
}

/**
 * 플랫폼 전체의 통계 (총관리자). 가게마다의 숫자와 그 합계다.
 * 예약과 방문은 가게의 결산(summarize)과 같은 기준으로 세고, 판매량은 menuSales의 합이다.
 */
export function platformStats(entries: { business: Business; ops: Ops; reviews: Review[] }[], now: number) {
  const stores = entries.map((e) => {
    const s = summarize(e.ops, now);
    const rating = ratingOf(e.reviews);
    return {
      id: e.business.id,
      name: e.business.name,
      kind: e.business.kind,
      todayReserved: s.today.reserved.count,
      todayPeople: s.today.reserved.people,
      todayCame: s.today.came.count,
      noShow: s.today.noShow,
      canceled: s.today.canceled,
      weekReserved: s.upcoming.reduce((sum, d) => sum + d.count, 0),
      weekPeople: s.upcoming.reduce((sum, d) => sum + d.people, 0),
      reviews: rating.count,
      rating: rating.avg,
      sold: Object.values(menuSales(e.business.menu, e.ops.visits)).reduce((sum, n) => sum + n, 0),
    };
  });
  const sum = (pick: (s: (typeof stores)[number]) => number) => stores.reduce((total, s) => total + pick(s), 0);
  const reviews = sum((s) => s.reviews);
  return {
    stores,
    total: {
      stores: stores.length,
      todayReserved: sum((s) => s.todayReserved),
      todayPeople: sum((s) => s.todayPeople),
      todayCame: sum((s) => s.todayCame),
      noShow: sum((s) => s.noShow),
      canceled: sum((s) => s.canceled),
      weekReserved: sum((s) => s.weekReserved),
      weekPeople: sum((s) => s.weekPeople),
      reviews,
      // 리뷰 수로 가중한 전체 평균 별점
      rating: reviews ? sum((s) => s.rating * s.reviews) / reviews : 0,
      sold: sum((s) => s.sold),
    },
  };
}

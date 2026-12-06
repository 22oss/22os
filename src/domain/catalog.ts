// Supabase에서 읽은 가게 정보를 화면이 쓰는 모양으로 바꾼다.
import type { Banner, Business, BusinessKind, Review } from "./business.ts";
import type { Ops, Slot } from "./ops.ts";

/** businesses 표의 한 줄. 그 가게의 자리, 메뉴, 리뷰를 함께 읽는다. */
export type BusinessRow = {
  id: string;
  name: string;
  kind: BusinessKind;
  area: string;
  intro: string;
  tags: string[];
  open_hour: number;
  close_hour: number;
  floor: Ops["floor"];
  image: string | null;
  image_credit: string | null;
  slot_label: string | null;
  menu_label: string | null;
  schedule_notice: string | null;
  agree_items: string[];
  slots: { id: string; name: string; capacity: number; note: string | null; layout: Slot["layout"] }[];
  menu_items: { id: string; name: string; price: number; note: string | null; except_slots: string[]; popular: boolean; sold: number; photo: string | null }[];
  reviews: ReviewRow[];
};

export type ReviewRow = { id: string; name: string; rating: number; text: string; created_at: string; user_id: string | null; photos: string[] | null };

export type BannerRow = { business_id: string; title: string; text: string };

/** reviews 표의 한 줄 */
export const toReview = (r: ReviewRow): Review => ({
  id: r.id,
  name: r.name,
  rating: r.rating,
  text: r.text,
  createdAt: Date.parse(r.created_at),
  userId: r.user_id ?? undefined,
  photos: r.photos?.length ? r.photos : undefined,
});

/** Supabase Data API(/rest/v1/ 아래)의 주소 */
export const BUSINESS_QUERY = "businesses?select=*,slots(*),menu_items(*),reviews(*)&order=sort&slots.order=sort&menu_items.order=sort&reviews.order=created_at.desc";
export const BANNER_QUERY = "banners?select=business_id,title,text&order=sort";

type Entry = { business: Business; ops: Ops; reviews: Review[] };

/**
 * shortcut: 자리의 지금 상태, 방문, 요청은 아직 DB에 없어서 id가 같은 예시 가게의 것을 얹는다. 예약을 DB에 저장하면 이 인자를 없앤다.
 */
export function toEntries(rows: BusinessRow[], demo: { business: Business; ops: Ops }[]): Entry[] {
  return rows.map((row) => {
    const live = demo.find((d) => d.business.id === row.id)?.ops;
    return {
      business: {
        id: row.id,
        name: row.name,
        kind: row.kind,
        area: row.area,
        intro: row.intro,
        tags: row.tags,
        hours: { open: row.open_hour, close: row.close_hour },
        image: row.image ? { src: row.image, credit: row.image_credit ?? undefined } : undefined,
        // 빈 이름은 넣지 않는다. undefined로 넣으면 업종의 이름을 덮어쓴다.
        labels: { ...(row.slot_label && { slot: row.slot_label }), ...(row.menu_label && { menu: row.menu_label }) },
        notice: row.schedule_notice || undefined,
        agree: row.agree_items?.length ? row.agree_items : undefined,
        menu: row.menu_items.map((m) => ({ id: m.id, name: m.name, price: m.price, note: m.note ?? undefined, except: m.except_slots, popular: m.popular || undefined, sold: m.sold || undefined, photo: m.photo ?? undefined })),
      },
      ops: {
        floor: row.floor,
        slots: row.slots.map((s) => {
          const was = live?.slots.find((x) => x.id === s.id);
          return { id: s.id, name: s.name, capacity: s.capacity, note: s.note ?? undefined, layout: s.layout, status: was?.status ?? "available", since: was?.since, blockedReason: was?.blockedReason };
        }),
        visits: live?.visits ?? [],
        requests: live?.requests ?? [],
      },
      reviews: row.reviews.map(toReview),
    };
  });
}

export const toBanners = (rows: BannerRow[]): Banner[] => rows.map((r) => ({ businessId: r.business_id, title: r.title, text: r.text }));

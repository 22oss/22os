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
  site_rule: string | null;
  ask_chips: string[];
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

/** 가게의 예약 문구 칸 (자리·메뉴 단계 이름, 일정 단계 안내문, 예약 전 약속) */
export type TextColumns = Pick<BusinessRow, "slot_label" | "menu_label" | "schedule_notice" | "agree_items">;

/** 예약 문구 칸을 화면이 쓰는 모양으로 바꾼다 */
export function toTexts(row: TextColumns): Pick<Business, "labels" | "notice" | "agree"> {
  return {
    // 빈 이름은 넣지 않는다. undefined로 넣으면 업종의 이름을 덮어쓴다.
    labels: { ...(row.slot_label && { slot: row.slot_label }), ...(row.menu_label && { menu: row.menu_label }) },
    notice: row.schedule_notice || undefined,
    agree: row.agree_items?.length ? row.agree_items : undefined,
  };
}

/**
 * 사장님이 고친 예약 문구를 다듬어 DB의 칸으로 바꾼다. 틀리면 이유를 돌려준다.
 * 빈 칸은 null이 되어 업종의 기본 문구가 나오고, 비워 둔 약속 줄은 빠진다. 길이 제한은 DB의 제약과 같다.
 */
export function cleanTexts(input: { slot: string; menu: string; notice: string; agree: string[] }): TextColumns | string {
  const [slot, menu, notice] = [input.slot, input.menu, input.notice].map((x) => x.trim());
  const agree = input.agree.map((x) => x.trim()).filter(Boolean);
  if (slot.length > 20 || menu.length > 20) return "단계 이름은 20자까지 쓸 수 있습니다.";
  if (notice.length > 200) return "안내문은 200자까지 쓸 수 있습니다.";
  if (agree.length > 3) return "약속은 3개까지 받을 수 있습니다.";
  if (agree.some((x) => x.length > 80)) return "약속 하나는 80자까지 쓸 수 있습니다.";
  // 손님 화면은 약속 문구로 체크를 구분한다
  if (new Set(agree).size < agree.length) return "같은 약속이 두 번 들어 있습니다.";
  return { slot_label: slot || null, menu_label: menu || null, schedule_notice: notice || null, agree_items: agree };
}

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
        ...toTexts(row),
        site: row.site_rule || undefined,
        asks: row.ask_chips?.length ? row.ask_chips : undefined,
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

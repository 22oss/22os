// 22OS는 여러 업체가 올라타는 예약·소통 플랫폼이다. 화면과 규칙은 모든 업체가 같고,
// 업종에 따라 달라지는 것은 여기의 용어뿐이다 (프로토타입 22os.html의 업종 프리셋).

/** 업종의 id. 처음부터 있는 것(restaurant, cafe, …)과 총관리자가 더한 것이 있다. */
export type BusinessKind = string;

export type Labels = {
  /** 손님을 배정하는 단위 */
  slot: string;
  /** 직원이 처리하는 일의 단위 */
  request: string;
  requestExample: string;
  cautionExample: string;
  /** 업체가 미리 올려 두고 손님이 예약할 때 고르는 것 */
  menu: string;
  /** 손님이 가게에 전하는 말의 예 */
  noteExample: string;
};

/**
 * turnMin: 예약 한 건이 자리를 차지한다고 보는 시간(분). 설정 화면이 생기면 업체별로 바꾼다.
 * moods: 손님이 예약하면서 고르는 기분. 있는 업종에서만 자리와 메뉴 사이에 묻고, 고른 것은 가게에 전해진다.
 * booking: 손님이 예약하면서 고르는 대상.
 *   floor는 배치도에서 자리를 고르고(일정 → 자리 → 메뉴),
 *   person은 사람을 고른 뒤 받을 것을 고른다(디자이너 → 시술 → 일정, 담당 중개사 → 상담 → 일정). 이때 예약 단위(slot)는 사람이다.
 */
export type KindDef = {
  name: string;
  turnMin: number;
  booking: "floor" | "person";
  labels: Labels;
  moods?: string[];
  /** 총관리자가 더한 업종이면, 예약 방식과 용어를 물려받은 원래 업종 */
  base?: string;
};

export const KINDS: Record<BusinessKind, KindDef> = {
  restaurant: {
    name: "음식점",
    turnMin: 90,
    booking: "floor",
    moods: ["축하·기념일", "데이트", "조용히", "가볍게", "든든하게", "스트레스 풀기"],
    labels: { slot: "테이블", request: "주문", requestExample: "닭갈비 2, 볶음밥 1", cautionExample: "갑각류 알레르기", menu: "메뉴", noteExample: "오이는 빼 주세요" },
  },
  cafe: {
    name: "카페",
    turnMin: 60,
    booking: "floor",
    labels: { slot: "테이블", request: "주문", requestExample: "아메리카노 2, 당근 케이크 1", cautionExample: "우유 알레르기", menu: "메뉴", noteExample: "얼음은 적게 넣어 주세요" },
  },
  beauty: {
    name: "미용실",
    turnMin: 60,
    booking: "person",
    labels: { slot: "디자이너", request: "시술·케어", requestExample: "컷 + 두피 클리닉", cautionExample: "두피 민감성", menu: "시술", noteExample: "앞머리는 자르지 말아 주세요" },
  },
  realestate: {
    name: "부동산",
    turnMin: 60,
    booking: "person",
    labels: { slot: "담당 중개사", request: "상담·임장", requestExample: "전세 매물 3건 브리핑", cautionExample: "특약 사전 안내 필요", menu: "상담", noteExample: "주차되는 곳 위주로 보고 싶어요" },
  },
  pcbang: {
    name: "PC방",
    turnMin: 120,
    booking: "floor",
    labels: { slot: "좌석", request: "먹거리·좌석 요청", requestExample: "짜파구리 세트 1", cautionExample: "22시 청소년 퇴장 확인", menu: "요금·먹거리", noteExample: "창가 쪽 자리면 좋겠어요" },
  },
  coworking: {
    name: "코워킹",
    turnMin: 120,
    booking: "floor",
    labels: { slot: "좌석·미팅룸", request: "공간 요청", requestExample: "미팅룸 HDMI 케이블", cautionExample: "다음 팀 예약 있음", menu: "이용권", noteExample: "빔프로젝터가 필요해요" },
  },
  other: {
    name: "기타",
    turnMin: 60,
    booking: "floor",
    labels: { slot: "자리", request: "요청", requestExample: "요청 내용", cautionExample: "주의할 점", menu: "메뉴", noteExample: "조용한 자리면 좋겠어요" },
  },
};

/**
 * 손님이 가게를 찾을 때 고르는 묶음. 총관리자가 이름을 정하고 업종을 넣는다.
 * 업종 하나는 카테고리 하나에만 든다. 업종 자체(용어, 예약 방식)는 KINDS가 정한다.
 */
export type Category = { id: string; name: string; kinds: BusinessKind[] };

export const DEFAULT_CATEGORIES: Category[] = [
  { id: "fnb", name: "F&B", kinds: ["restaurant", "cafe"] },
  { id: "beauty", name: "미용실", kinds: ["beauty"] },
  { id: "realestate", name: "부동산", kinds: ["realestate"] },
  { id: "pcbang", name: "PC방", kinds: ["pcbang"] },
  { id: "coworking", name: "코워킹", kinds: ["coworking"] },
  { id: "other", name: "기타", kinds: ["other"] },
];

function nameError(list: Category[], name: string, selfId?: string): string | null {
  if (!name.trim()) return "카테고리 이름을 입력하세요.";
  if (list.some((c) => c.id !== selfId && c.name === name.trim())) return "같은 이름의 카테고리가 이미 있습니다.";
  return null;
}

// 아래 넷은 바뀐 목록을 돌려주고, 할 수 없으면 손님이 아니라 총관리자에게 보여 줄 이유(문자열)를 돌려준다.
export function addCategory(list: Category[], id: string, name: string): Category[] | string {
  return nameError(list, name) ?? [...list, { id, name: name.trim(), kinds: [] }];
}

export function renameCategory(list: Category[], id: string, name: string): Category[] | string {
  return nameError(list, name, id) ?? list.map((c) => (c.id === id ? { ...c, name: name.trim() } : c));
}

/** 업종이 들어 있으면 지우지 못한다. 지우면 그 업종의 가게가 손님 화면의 어느 카테고리에도 나오지 않게 된다. */
export function removeCategory(list: Category[], id: string): Category[] | string {
  if (list.find((c) => c.id === id)?.kinds.length) return "업종이 들어 있는 카테고리는 지울 수 없습니다. 업종을 먼저 다른 카테고리로 옮기세요.";
  return list.filter((c) => c.id !== id);
}

/** 표지 색과 아이콘처럼 처음부터 있는 업종에만 정해 둔 것을 찾을 때 쓴다 */
export const baseKind = (kind: BusinessKind): BusinessKind => KINDS[kind]?.base ?? kind;

/**
 * 카테고리 안에 업종(소분류)을 하나 더한다. 바탕이 되는 업종의 예약 방식과 용어를 물려받고 이름만 다르다.
 * shortcut: 업종을 DB에 두기 전까지는 KINDS 표에 바로 더한다(브라우저 메모리에만 남는다). DB로 옮길 때 이 함수가 표를 고치지 않게 바꾼다.
 */
export function addKind(list: Category[], id: string, name: string, base: BusinessKind, categoryId: string): Category[] | string {
  const label = name.trim();
  if (!label) return "업종 이름을 입력하세요.";
  if (Object.values(KINDS).some((k) => k.name === label)) return "같은 이름의 업종이 이미 있습니다.";
  if (!KINDS[base]) return "바탕이 되는 업종을 골라 주세요.";
  if (!list.some((c) => c.id === categoryId)) return "카테고리를 찾을 수 없습니다.";
  KINDS[id] = { ...KINDS[base], name: label, base: baseKind(base) };
  return list.map((c) => (c.id === categoryId ? { ...c, kinds: [...c.kinds, id] } : c));
}

export function moveKind(list: Category[], kind: BusinessKind, toId: string): Category[] | string {
  if (!list.some((c) => c.id === toId)) return "옮길 카테고리를 찾을 수 없습니다.";
  return list.map((c) => ({ ...c, kinds: c.id === toId ? [...c.kinds.filter((k) => k !== kind), kind] : c.kinds.filter((k) => k !== kind) }));
}

export type Business = {
  id: string;
  name: string;
  kind: BusinessKind;
  /** 아래는 손님 화면에 보이는 소개 */
  area: string;
  intro: string;
  tags: string[];
  /** 예약을 받는 시각(시). open부터 close 전까지 30분 단위로 받는다. */
  hours: { open: number; close: number };
  /** 업체가 미리 올려 둔 메뉴. 손님이 예약하면서 고른다. */
  menu: MenuItem[];
  /** 표지 사진. 없으면 업종 색 바탕에 이름 첫 두 글자를 쓴다. credit은 사진과 함께 보여 줄 출처다. */
  image?: { src: string; credit?: string };
};

/**
 * price는 원 단위. 0이면 무료로 보여 준다.
 * except는 사람을 고르는 업종에서 이것을 하지 않는 사람(자리 id)이다. 비어 있으면 누구나 한다.
 * popular는 사업주가 직접 켠 "인기" 표시이고, sold는 지금까지 팔린 수량이다. 인기 순위는 sold로 정한다(summary.ts의 menuRanks).
 */
export type MenuItem = { id: string; name: string; price: number; note?: string; except?: string[]; popular?: boolean; sold?: number };

/** 그 사람이 이것을 하는가. 따로 빼 두지 않았으면 누구나 한다. */
export const canDo = (item: MenuItem, slotId: string) => !item.except?.includes(slotId);

/** 고른 것을 한 사람이 모두 할 수 있어야 예약을 맡는다. 그럴 수 있는 사람만 남긴다. */
export const whoCan = (items: MenuItem[], slotIds: string[]) => slotIds.filter((id) => items.every((m) => canDo(m, id)));

/** 이름이나 설명에 찾는 말이 들어 있는 것만 남긴다. 찾는 말이 비어 있으면 모두 남긴다. */
export function findMenu(menu: MenuItem[], query: string): MenuItem[] {
  const q = query.trim().toLowerCase();
  return q ? menu.filter((m) => `${m.name} ${m.note ?? ""}`.toLowerCase().includes(q)) : menu;
}

export function checkMenuItem(name: string, price: number): string | null {
  if (!name.trim()) return "이름을 입력하세요.";
  if (!Number.isInteger(price) || price < 0) return "가격은 0원 이상의 숫자로 입력하세요.";
  return null;
}

export type Review = { id: string; name: string; rating: number; text: string; createdAt: number };

export const REVIEW_SORTS = { new: "최신순", old: "오래된 순", high: "별점 높은 순", low: "별점 낮은 순" } as const;
export type ReviewSort = keyof typeof REVIEW_SORTS;

/** 별점이 같으면 최근 것이 먼저 온다 */
export function sortReviews(reviews: Review[], by: ReviewSort): Review[] {
  const recent = (a: Review, b: Review) => b.createdAt - a.createdAt;
  return [...reviews].sort((a, b) => {
    if (by === "new") return recent(a, b);
    if (by === "old") return recent(b, a);
    return (by === "high" ? b.rating - a.rating : a.rating - b.rating) || recent(a, b);
  });
}

/**
 * 첫 화면 맨 위에 거는 배너. 누르면 link로 간다. link가 없고 detail이면 이벤트 안내 창을 열고, 둘 다 없으면 눌러도 아무 일이 없다.
 * tone은 이미지 둘레에 남는 자리를 채우는 색이다.
 */
export type TopBanner = { id: string; src: string; alt: string; tone: string; link?: string; detail?: boolean };

/** 배너를 눌렀을 때 갈 주소로 쓸 수 있는가. 비워 두거나, 앱 안의 경로(/로 시작)나 https 주소여야 한다. */
export function checkLink(link: string): string | null {
  const v = link.trim();
  if (!v || (v.startsWith("/") && !v.startsWith("//") && !/\s/.test(v))) return null;
  if (v.startsWith("https://") && URL.canParse(v)) return null;
  return "주소는 /로 시작하는 앱 안의 경로나 https:// 로 시작하는 주소로 적어 주세요.";
}

/** 첫 화면에 거는 홍보 배너. 지금은 예시이고, 나중에 플랫폼 운영자가 관리한다. */
export type Banner = { businessId: string; title: string; text: string };

export function ratingOf(reviews: Review[]): { avg: number; count: number } {
  const count = reviews.length;
  return { avg: count ? reviews.reduce((sum, r) => sum + r.rating, 0) / count : 0, count };
}

/** 리뷰를 받아도 되는지. 안 되면 손님에게 보여 줄 이유를 돌려준다. */
export function checkReview(rating: number, text: string): string | null {
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return "별점을 골라 주세요.";
  if (text.trim().length < 5) return "리뷰를 다섯 글자 이상 적어 주세요.";
  return null;
}

const HOUR = 3_600_000;
const KST = 9 * HOUR;

/** 한국 시간으로 그 시각이 속한 날의 0시 */
export const dayStart = (t: number) => Math.floor((t + KST) / (24 * HOUR)) * 24 * HOUR - KST;

/** 그 날 손님이 고를 수 있는 예약 시각(30분 단위). 지금부터 30분 안의 시각은 뺀다. */
export function bookingTimes(hours: Business["hours"], day: number, now: number): number[] {
  const times: number[] = [];
  for (let h = hours.open; h < hours.close; h += 0.5) {
    const t = dayStart(day) + h * HOUR;
    if (t >= now + HOUR / 2) times.push(t);
  }
  return times;
}

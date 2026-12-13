// 프로토타입(22os.html)의 업종 예시를 옮긴 데모 데이터. 실제 업체의 데이터가 아니다.
// 음식점 배치는 docs/floorplan-demo.svg와 같은 예시 배치다.
import type { TopBanner } from "./banner.ts";
import type { Banner, Business, Review } from "./business.ts";
import { applyCommand, type Ops } from "./ops.ts";

const MIN = 60_000;

export function sampleOps(now: number): Ops {
  return {
    floor: {
      w: 1480,
      h: 800,
      fixtures: [
        { kind: "window", label: "창가", x: 70, y: 0, w: 220, h: 10 },
        { kind: "window", label: "", x: 340, y: 0, w: 220, h: 10 },
        { kind: "window", label: "", x: 630, y: 0, w: 280, h: 10 },
        { kind: "entrance", label: "입구", x: 0, y: 570, w: 10, h: 130 },
        { kind: "box", label: "카운터 · 계산", x: 170, y: 700, w: 300, h: 70 },
        { kind: "zone", label: "주방", x: 1140, y: 0, w: 340, h: 800 },
      ],
    },
    slots: [
      { id: "s1", name: "A-1", capacity: 2, status: "occupied", since: now - 22 * MIN, layout: { x: 90, y: 95, w: 180, h: 150 } },
      { id: "s2", name: "A-2", capacity: 2, status: "available", layout: { x: 360, y: 95, w: 180, h: 150 } },
      { id: "s3", name: "A-3", capacity: 4, status: "cleaning", since: now - 6 * MIN, layout: { x: 640, y: 95, w: 260, h: 150 } },
      { id: "s4", name: "B-1", capacity: 4, status: "held", since: now - 40 * MIN, layout: { x: 130, y: 350, w: 260, h: 150 } },
      { id: "s5", name: "B-2", capacity: 4, status: "available", layout: { x: 500, y: 350, w: 260, h: 150 } },
      { id: "s6", name: "C-1", capacity: 6, status: "blocked", since: now - 90 * MIN, blockedReason: "의자 수리 점검 중", layout: { x: 720, y: 585, w: 340, h: 150 } },
    ],
    visits: [
      { id: "v1", source: "reservation", name: "김민희", partySize: 2, note: "창가 희망 · 닭갈비 사전선택", scheduledAt: now - 25 * MIN, status: "seated", slotId: "s1", arrivedAt: now - 23 * MIN, seatedAt: now - 22 * MIN },
      { id: "v2", source: "reservation", name: "이정훈", partySize: 3, caution: "견과류 알레르기", scheduledAt: now + 10 * MIN, status: "expected", slotId: "s4" },
      { id: "v3", source: "reservation", name: "박지민", partySize: 2, note: "10분 지각 연락 옴 (자리 유지)", scheduledAt: now - 5 * MIN, status: "late", slotId: null },
      { id: "v4", source: "reservation", name: "최서연", partySize: 4, note: "회사 식대 선결제 팀", scheduledAt: now + 25 * MIN, status: "expected", slotId: null },
    ],
    requests: [
      { id: "r1", visitId: "v1", slotId: "s1", text: "닭갈비 2인분 + 볶음밥 1", status: "in_progress", deferred: false, check: null, createdAt: now - 4 * MIN, startedAt: now - 3 * MIN },
      { id: "r2", visitId: "v2", slotId: "s4", text: "알레르기 제외 양념 별도 준비", status: "received", deferred: false, check: { text: "견과류 소스 완전 분리 확인" }, createdAt: now - 2 * MIN },
      { id: "r3", visitId: "v1", slotId: "s1", text: "물 추가 및 앞접시 요청", status: "received", deferred: true, check: null, createdAt: now - 1 * MIN },
    ],
  };
}

function salonOps(now: number): Ops {
  return {
    floor: {
      w: 1480,
      h: 800,
      fixtures: [
        { kind: "window", label: "창가", x: 80, y: 0, w: 520, h: 10 },
        { kind: "entrance", label: "입구", x: 0, y: 560, w: 10, h: 130 },
        { kind: "box", label: "카운터", x: 150, y: 640, w: 300, h: 80 },
        { kind: "zone", label: "샴푸실", x: 1040, y: 0, w: 440, h: 800 },
      ],
    },
    slots: [
      { id: "c1", name: "지수 원장", note: "컷, 두피 클리닉", capacity: 1, status: "occupied", since: now - 35 * MIN, layout: { x: 110, y: 110, w: 240, h: 150 } },
      { id: "c2", name: "민아 디자이너", note: "두피 클리닉", capacity: 1, status: "blocked", since: now - 120 * MIN, blockedReason: "오늘 휴무", layout: { x: 420, y: 110, w: 240, h: 150 } },
      { id: "c3", name: "하린 네일리스트", note: "젤네일", capacity: 1, status: "held", since: now - 60 * MIN, layout: { x: 560, y: 400, w: 240, h: 150 } },
      { id: "c4", name: "서아 실장", note: "컷", capacity: 1, status: "cleaning", since: now - 8 * MIN, layout: { x: 1140, y: 320, w: 240, h: 150 } },
    ],
    visits: [
      { id: "a1", source: "reservation", name: "한소희", partySize: 1, note: "컷 + 클리닉 · 저자극 앰플 사용", caution: "두피 민감성", scheduledAt: now - 40 * MIN, status: "seated", slotId: "c1", arrivedAt: now - 38 * MIN, seatedAt: now - 35 * MIN },
      { id: "a2", source: "reservation", name: "정유진", partySize: 1, note: "젤네일 아트 · 앞 타임 10분 지연 안내함", scheduledAt: now + 20 * MIN, status: "expected", slotId: "c3" },
      { id: "a3", source: "reservation", name: "오민석", partySize: 1, note: "다운펌 + 컷 · 첫 방문", scheduledAt: now + 110 * MIN, status: "expected", slotId: null },
    ],
    requests: [
      { id: "q1", visitId: "a1", slotId: "c1", text: "저자극 두피 앰플 도포 및 스티머 15분", status: "in_progress", deferred: false, check: { text: "민감성 피부 패치·온도 확인" }, createdAt: now - 5 * MIN, startedAt: now - 4 * MIN },
      { id: "q2", visitId: null, slotId: null, text: "인스타 DM: 내일 오후 3시 염색 예약 문의", status: "received", deferred: true, check: null, createdAt: now - 3 * MIN },
    ],
  };
}

/** PC방 예시 배치: 마주 보는 두 줄의 개인석, 커플석, 팀룸. 좌석마다 모니터가 놓인 쪽이 있다. */
function pcOps(now: number): Ops {
  const row = (letter: string, y: number, desk: "top" | "bottom") =>
    Array.from({ length: 6 }, (_, i) => ({
      id: `${letter.toLowerCase()}${i + 1}`,
      name: `${letter}${i + 1}`,
      capacity: 1,
      status: "available" as const,
      layout: { x: 100 + i * 132, y, w: 120, h: 130, desk },
    }));
  const b = row("B", 240, "top");
  return {
    floor: {
      w: 1480,
      h: 800,
      fixtures: [
        { kind: "entrance", label: "입구", x: 0, y: 610, w: 10, h: 130 },
        { kind: "box", label: "카운터 · 먹거리", x: 100, y: 660, w: 320, h: 80 },
        { kind: "zone", label: "흡연실", x: 1100, y: 0, w: 380, h: 800 },
      ],
    },
    slots: [
      // A줄과 B줄은 모니터를 사이에 두고 마주 본다
      ...row("A", 70, "bottom"),
      ...b.slice(0, 5),
      { ...b[5], status: "blocked", since: now - 50 * MIN, blockedReason: "모니터 수리 중" },
      { id: "c1", name: "커플 1", capacity: 2, status: "available", note: "2인 소파석", layout: { x: 100, y: 450, w: 250, h: 130, desk: "top" } },
      { id: "c2", name: "커플 2", capacity: 2, status: "available", note: "2인 소파석", layout: { x: 380, y: 450, w: 250, h: 130, desk: "top" } },
      { id: "t1", name: "팀룸 1", capacity: 5, status: "available", note: "다섯 명이 나란히", layout: { x: 690, y: 430, w: 350, h: 140, desk: "top" } },
      { id: "t2", name: "팀룸 2", capacity: 5, status: "available", note: "다섯 명이 나란히", layout: { x: 690, y: 630, w: 350, h: 140, desk: "top" } },
    ],
    visits: [],
    requests: [],
  };
}

/** 배치를 따로 그리지 않은 예시 업체: 자리만 순서대로 놓는다 */
function quickOps(slots: [name: string, capacity: number, note?: string][]): Ops {
  let ops = emptyOps();
  slots.forEach(([name, capacity, note], i) => {
    const result = applyCommand(ops, { type: "add_slot", id: `s${i + 1}`, name, capacity, note }, 0);
    if (result.ok) ops = result.ops;
  });
  return ops;
}

type SampleEntry = { business: Business; ops: Ops; reviews: Review[] };

// 예시 판매량(메뉴에 올린 순서대로)과, 사업주가 직접 "인기"로 표시해 둔 메뉴. 실제 숫자가 아니다.
const SOLD: Record<string, number[]> = {
  parrot: [140, 88, 52, 117],
  "22bunsik": [182, 96, 61, 38],
  atelier22: [74, 41, 29],
  ongi: [120, 64, 57],
  hwaro: [210, 45, 80],
  gyeol: [95, 33, 48],
  maeul: [26, 4, 9],
  playzone: [58, 160, 21, 72, 54],
  workroom: [44, 61, 18, 12, 7],
};
const POPULAR: Record<string, string[]> = { parrot: ["m4"], hwaro: ["m3"] };

/** 플랫폼에 올라와 있는 예시 업체들 */
export function samplePlatform(now: number): SampleEntry[] {
  const DAY = 24 * 60 * MIN;
  let n = 0;
  const rv = (name: string, rating: number, text: string, daysAgo: number): Review => ({
    id: `rv${++n}`,
    name,
    rating,
    text,
    createdAt: now - daysAgo * DAY,
  });
  const entries: SampleEntry[] = [
    {
      business: { id: "parrot", name: "앵무새 카페", kind: "cafe", area: "연남", intro: "앵무새와 함께 쉬어 가는 카페. 먹이 주기 체험은 예약할 때 골라 두세요", tags: ["새장 옆 자리", "체험 미리 선택"], site: "케어 시간 안내 · 강한 향수 자제", asks: ["교감존 거리감", "먹이 체험 함께", "아이 동반"], hours: { open: 11, close: 20 }, labels: { slot: "교감존·좌석", menu: "입장권·먹이" }, notice: "줄이 그어진 시간은 앵무새 아이들 낮잠(케어) 시간이거나 정원이 마감됐습니다. 강한 향수·핸드크림은 자제해 주세요.", agree: ["강한 향수·핸드크림 자제 및 입실 전 손 소독 약속", "아이들을 손으로 꽉 잡지 않고 사장님 안내에 따라 안전하게 교감", "초등학생 이하 아동 동반 시 보호자 상시 옆에서 케어 약속"], menu: [{ id: "m1", name: "아메리카노", price: 4500 }, { id: "m2", name: "카페라테", price: 5000 }, { id: "m3", name: "당근 케이크", price: 6500 }, { id: "m4", name: "앵무새 먹이 주기 체험", price: 3000, note: "해바라기씨 한 컵" }] },
      ops: quickOps([["창가 1", 2], ["창가 2", 2], ["큰 테이블", 4], ["새장 옆", 4, "앵무새가 가까이 옵니다"]]),
      reviews: [
        rv("서준", 5, "예약해 둔 새장 옆 자리에 앉았더니 앵무새가 어깨에 올라왔어요.", 1),
        rv("채원", 5, "먹이 주기 체험을 미리 골라 두니 도착하자마자 준비해 주셨습니다.", 4),
        rv("이안", 5, "아이와 갔는데 직원분이 새를 다루는 법을 차근차근 알려 주셨어요.", 9),
      ],
    },
    {
      business: { id: "22bunsik", name: "22분식당 성수점", kind: "restaurant", area: "성수", intro: "닭갈비와 볶음밥이 22분 안에 나오는 한 상", tags: ["단체석", "메뉴 미리 주문"], site: "90분 동안 자리 유지", asks: ["안쪽 자리", "조용히 식사", "아이 의자"], hours: { open: 11, close: 21 }, menu: [{ id: "m1", name: "닭갈비", price: 13000, note: "1인분" }, { id: "m2", name: "볶음밥", price: 3000 }, { id: "m3", name: "막국수", price: 9000 }, { id: "m4", name: "계란찜", price: 4000 }] },
      ops: sampleOps(now),
      reviews: [
        rv("민희", 5, "예약한 시간에 가니 창가 자리가 준비돼 있었어요. 볶음밥까지 꼭 드세요.", 1),
        rv("정훈", 4, "알레르기를 미리 적었더니 양념을 따로 챙겨 주셨습니다.", 3),
        rv("서연", 5, "회사 점심으로 네 명이 갔는데 기다리지 않고 바로 앉았어요.", 9),
      ],
    },
    {
      business: { id: "atelier22", name: "아뜰리에 22", kind: "beauty", area: "망원", intro: "두피 상태부터 보는 헤어·네일 살롱", tags: ["두피 상담", "헤어·네일 함께"], site: "상담 포함 소요 시간 안내", asks: ["두피 민감", "조용히 진행", "네일 함께"], hours: { open: 10, close: 20 }, menu: [{ id: "m1", name: "컷", price: 25000, except: ["c2", "c3"] }, { id: "m2", name: "두피 클리닉", price: 40000, note: "저자극 앰플", except: ["c3", "c4"] }, { id: "m3", name: "젤네일", price: 50000, except: ["c1", "c2", "c4"] }] },
      ops: salonOps(now),
      reviews: [
        rv("소희", 5, "두피가 예민한 편인데 저자극 제품으로 바꿔 주셨어요.", 2),
        rv("유진", 4, "앞 손님이 늦어져서 10분 기다렸지만 미리 연락을 주셨습니다.", 6),
      ],
    },
    {
      business: { id: "ongi", name: "온기식탁 연남점", kind: "restaurant", area: "연남", intro: "혼자 와도 편한 집밥 한 상", tags: ["1인 바 좌석", "점심 예약"], site: "90분 동안 자리 유지", asks: ["혼자 식사", "바 좌석", "조용히 식사"], hours: { open: 11, close: 21 }, menu: [{ id: "m1", name: "집밥 한 상", price: 11000, note: "반찬이 매일 바뀝니다" }, { id: "m2", name: "제육볶음 정식", price: 12000 }, { id: "m3", name: "된장찌개 정식", price: 10000 }] },
      ops: quickOps([["바 1", 1], ["바 2", 1], ["2인 1", 2], ["2인 2", 2], ["4인 1", 4]]),
      reviews: [
        rv("하늘", 5, "혼자 가도 눈치 보이지 않는 자리 배치가 좋아요.", 4),
        rv("도윤", 4, "반찬이 매일 바뀝니다. 점심에는 예약이 필수예요.", 11),
        rv("지안", 4, "조용해서 이야기 나누기 좋았습니다.", 20),
      ],
    },
    {
      business: { id: "hwaro", name: "화로 이이 합정점", kind: "restaurant", area: "합정", intro: "숯불에 굽는 돼지갈비, 여럿이 앉는 큰 테이블", tags: ["단체석", "주차"], site: "90분 동안 자리 유지", asks: ["한 테이블로", "주차 필요", "아이 의자"], hours: { open: 16, close: 23 }, menu: [{ id: "m1", name: "돼지갈비", price: 17000, note: "1인분" }, { id: "m2", name: "된장찌개", price: 3000 }, { id: "m3", name: "냉면", price: 8000 }] },
      ops: quickOps([["1번", 4], ["2번", 4], ["3번", 6], ["4번", 8]]),
      reviews: [
        rv("태민", 5, "여덟 명 자리를 한 테이블로 잡아 주셔서 회식하기 편했습니다.", 2),
        rv("수아", 3, "고기는 맛있는데 환기가 조금 아쉬웠어요.", 8),
      ],
    },
    {
      business: { id: "gyeol", name: "헤어살롱 결", kind: "beauty", area: "성수", intro: "상담을 길게 하는 컷과 펌", tags: ["긴 상담"], site: "상담 포함 소요 시간 안내", asks: ["조용히 진행", "대화 편하게", "상담 먼저"], hours: { open: 10, close: 20 }, menu: [{ id: "m1", name: "컷", price: 30000 }, { id: "m2", name: "펌", price: 120000, except: ["s2", "s3"] }, { id: "m3", name: "염색", price: 90000, except: ["s3"] }] },
      ops: quickOps([["유나 원장", 1, "컷, 펌, 염색"], ["도현 실장", 1, "컷, 염색"], ["소윤 디자이너", 1, "컷"]]),
      reviews: [
        rv("예린", 5, "원하는 길이를 사진 없이도 정확히 맞춰 주셨어요.", 5),
        rv("준호", 5, "예약 시간에 딱 시작합니다. 기다린 적이 없어요.", 14),
        rv("가은", 4, "펌이 오래 가요. 가격은 조금 있는 편입니다.", 30),
      ],
    },
    {
      business: { id: "maeul", name: "마을공인중개사", kind: "realestate", area: "마포", intro: "전월세 상담과 임장 동행을 예약으로", tags: ["임장 동행", "전월세 상담"], site: "계약 강요 없음 · 볼 범위 사전 확정", asks: ["핵심만 짧게", "주차 가능 매물", "반려동물 가능"], hours: { open: 10, close: 18 }, menu: [{ id: "m1", name: "전월세 상담", price: 0 }, { id: "m3", name: "매매 상담", price: 0, except: ["s1"] }, { id: "m2", name: "임장 동행", price: 0, note: "매물 세 곳까지", except: ["s1"] }] },
      ops: quickOps([["김 소장", 1, "전월세"], ["이 실장", 1, "매매, 임장 동행"]]),
      reviews: [rv("현우", 4, "보고 싶은 조건을 미리 적어 가니 매물 세 곳을 바로 볼 수 있었습니다.", 7)],
    },
    {
      business: { id: "playzone", name: "플레이존 PC 홍대점", kind: "pcbang", area: "홍대", intro: "개인석, 커플석, 다섯 명 팀룸을 미리 잡아 두는 PC방", tags: ["팀룸", "커플석"], site: "120분 동안 자리 유지", asks: ["팀석 붙은 자리", "조용한 구역", "흡연실 먼 자리"], hours: { open: 9, close: 23 }, menu: [{ id: "m4", name: "1시간 이용", price: 1500 }, { id: "m1", name: "3시간 이용", price: 4500 }, { id: "m5", name: "헤드셋 대여", price: 1000 }, { id: "m2", name: "라면", price: 4000 }, { id: "m3", name: "볶음밥", price: 6500 }] },
      ops: pcOps(now),
      reviews: [
        rv("시우", 4, "다섯 명이 나란히 앉으려면 팀룸 예약이 편해요.", 3),
        rv("나은", 3, "주말 저녁에는 조금 시끄럽습니다.", 12),
      ],
    },
    {
      business: { id: "workroom", name: "워크룸 22", kind: "coworking", area: "성수", intro: "시간 단위로 빌리는 좌석과 미팅룸", tags: ["미팅룸", "조용함"], site: "120분 동안 자리 유지", asks: ["통화 눈치 없음", "조용한 자리", "콘센트 가까이"], hours: { open: 9, close: 21 }, menu: [{ id: "m1", name: "1인석 1일권", price: 15000 }, { id: "m2", name: "미팅룸 A 1시간", price: 20000, note: "네 명" }, { id: "m3", name: "미팅룸 B 1시간", price: 35000, note: "여덟 명" }, { id: "m4", name: "모니터 대여", price: 5000 }, { id: "m5", name: "젠더 대여", price: 0, note: "HDMI·USB-C" }] },
      ops: quickOps([["1인석 1", 1, "창가 · 통화는 미팅룸에서"], ["1인석 2", 1, "창가 · 통화는 미팅룸에서"], ["미팅룸 A", 4, "통화 가능"], ["미팅룸 B", 8, "통화 가능"]]),
      reviews: [
        rv("지호", 5, "미팅룸에 HDMI 케이블과 화이트보드가 다 있어요.", 1),
        rv("다인", 4, "조용해서 집중하기 좋습니다. 콘센트도 넉넉해요.", 10),
      ],
    },
  ];
  return entries.map((e) => ({
    ...e,
    business: {
      ...e.business,
      menu: e.business.menu.map((m, i) => ({ ...m, sold: SOLD[e.business.id]?.[i], popular: POPULAR[e.business.id]?.includes(m.id) || undefined })),
    },
  }));
}

/** 사업주에게 보이는 예시 공지 */
export const sampleAnnouncements = (now: number) => [
  {
    id: "n1",
    title: "이미지 사이즈 가이드가 생겼습니다",
    body: "가게 표지 사진과 배너를 준비하실 때 업체 목록의 \"이미지 사이즈 가이드\"를 참고해 주세요. 표지 사진은 가로로 긴 1600 × 900 px, 주인공은 세로 가운데에 두는 것이 좋습니다.",
    createdAt: now - 3_600_000,
  },
];

// 이벤트 배너 두 장이 함께 여는 안내 창. 배너 이미지 안의 글은 휴대폰에서 작아 읽기 어려워 같은 내용을 글로 적어 둔다.
const EVENT_DETAIL = {
  type: "detail" as const,
  title: "22OS가 쏜다! 우리 동네 가족매장 특별 콜라보",
  body: [
    "미용실 × 정육·식당 × 앵무새 카페",
    "",
    "가게를 방문해 체험하고 인증하면",
    "· 앵무새 카페 입장료 무료 (체험 필수)",
    "· 달콤한 앵무새 간식 증정",
    "· 22OS가 준비한 특별 간식",
    "",
    "참여 방법",
    "1. 방문 전에 가게 앞 배너 사진을 찍습니다.",
    "2. 매장 체험 뒤 직원에게 보여 줍니다. (사장님 확인 필수)",
    "3. 방문 후기와 인증을 남기면 피드백 상금을 드립니다.",
    "",
    "준비된 수량(50개)이 소진되면 조기 마감될 수 있습니다. 체험 인증과 사장님 확인이 끝나야 적용됩니다.",
  ].join("\n"),
  button: { label: "앵무새 카페 예약하기", href: "/store/parrot" },
};

/** 첫 화면 맨 위에 거는 배너의 처음 값. 총관리자가 배너 관리에서 바꾼다. */
export const sampleTopBanners: TopBanner[] = [
  {
    id: "festival",
    name: "가족매장 콜라보 (축제 그림)",
    src: "/images/event-festival.jpg",
    alt: "22OS가 쏜다! 우리 동네 가족매장 특별 콜라보. 가게 방문 체험 후 인증만 하면 100% 선물 증정. 찍고, 즐기고, 상금까지.",
    bg: "#e3f1f6",
    fit: "contain",
    credit: "Gemini AI 생성",
    action: EVENT_DETAIL,
  },
  {
    id: "collab",
    name: "가족매장 콜라보 (혜택 안내)",
    src: "/images/event-collab.jpg",
    alt: "22OS가 쏜다! 우리 동네 가족매장 특별 콜라보: 미용실, 정육·식당, 앵무새 카페. 혜택과 참여 방법 안내.",
    bg: "#f7efdc",
    fit: "contain",
    credit: "Gemini AI 생성",
    action: EVENT_DETAIL,
  },
];

/** 첫 화면에 거는 예시 배너 */
export const sampleBanners: Banner[] = [
  { businessId: "parrot", title: "앵무새와 쉬어 가세요", text: "새장 옆 자리와 먹이 체험을 미리" },
  { businessId: "hwaro", title: "연말 모임은 자리부터", text: "여덟 명까지 한 테이블" },
  { businessId: "atelier22", title: "처음이면 두피 진단부터", text: "고민을 미리 적어 두세요" },
  { businessId: "workroom", title: "회의 전에 미팅룸부터", text: "네 명 방, 여덟 명 방" },
];

/** 새로 추가한 업체의 빈 상태 */
export function emptyOps(): Ops {
  return { floor: { w: 1480, h: 800, fixtures: [] }, slots: [], visits: [], requests: [] };
}

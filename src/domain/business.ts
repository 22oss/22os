// 22OS는 여러 업체가 올라타는 예약·소통 플랫폼이다. 화면과 규칙은 모든 업체가 같고,
// 업종에 따라 달라지는 것은 여기의 용어뿐이다 (프로토타입 22os.html의 업종 프리셋).

export type BusinessKind = "restaurant" | "beauty" | "realestate" | "pcbang" | "coworking" | "other";

export type Labels = {
  /** 손님을 배정하는 단위 */
  slot: string;
  /** 직원이 처리하는 일의 단위 */
  request: string;
  requestExample: string;
  cautionExample: string;
};

export const KINDS: Record<BusinessKind, { name: string; labels: Labels }> = {
  restaurant: {
    name: "음식점",
    labels: { slot: "테이블", request: "주문", requestExample: "닭갈비 2, 볶음밥 1", cautionExample: "갑각류 알레르기" },
  },
  beauty: {
    name: "미용실",
    labels: { slot: "시술석", request: "시술·케어", requestExample: "컷 + 두피 클리닉", cautionExample: "두피 민감성" },
  },
  realestate: {
    name: "부동산",
    labels: { slot: "상담석", request: "상담·임장", requestExample: "전세 매물 3건 브리핑", cautionExample: "특약 사전 안내 필요" },
  },
  pcbang: {
    name: "PC방",
    labels: { slot: "좌석", request: "먹거리·좌석 요청", requestExample: "짜파구리 세트 1", cautionExample: "22시 청소년 퇴장 확인" },
  },
  coworking: {
    name: "코워킹",
    labels: { slot: "좌석·미팅룸", request: "공간 요청", requestExample: "미팅룸 HDMI 케이블", cautionExample: "다음 팀 예약 있음" },
  },
  other: {
    name: "기타",
    labels: { slot: "자리", request: "요청", requestExample: "요청 내용", cautionExample: "주의할 점" },
  },
};

export type Business = { id: string; name: string; kind: BusinessKind };

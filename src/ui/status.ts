import type { SlotStatus } from "@/domain/transitions";

// 프로토타입(22os.html)의 상태색. 색만으로 구분하지 않도록 화면에는 항상 글자를 함께 쓴다.
export const SLOT_STYLE: Record<
  SlotStatus,
  { fill: string; stroke: string; text: string; dashed: boolean }
> = {
  available: { fill: "#ECFDF5", stroke: "#10B981", text: "#065F46", dashed: false },
  occupied: { fill: "#E8F0EC", stroke: "#2F5D46", text: "#234635", dashed: false },
  cleaning: { fill: "#FFFBEB", stroke: "#F59E0B", text: "#92400E", dashed: false },
  held: { fill: "#EFF6FF", stroke: "#3B82F6", text: "#1E40AF", dashed: true },
  blocked: { fill: "#FEF2F2", stroke: "#EF4444", text: "#991B1B", dashed: true },
};

export const SLOT_ORDER: SlotStatus[] = [
  "available",
  "occupied",
  "cleaning",
  "held",
  "blocked",
];

/** 배치도가 작게 그려질 때 쓰는 두 글자 상태 이름 */
export const SLOT_SHORT: Record<SlotStatus, string> = {
  available: "가능",
  occupied: "이용",
  cleaning: "정리",
  held: "홀드",
  blocked: "불가",
};

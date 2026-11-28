// 프로토타입(22os.html)의 음식점 예시를 옮긴 데모 데이터. 실증 매장의 실제 데이터가 아니다.
// 배치는 docs/floorplan-demo.svg와 같은 예시 배치다.
import type { Ops } from "./ops.ts";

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
        { kind: "counter", label: "카운터 · 계산", x: 170, y: 700, w: 300, h: 70 },
        { kind: "kitchen", label: "주방", x: 1140, y: 0, w: 340, h: 800 },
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

"use client";

import { occupant, openRequests, SLOT_LABEL, type Fixture, type Ops, type Slot } from "@/domain/ops";
import { fromNow, hhmm } from "@/ui/format";
import { SLOT_SHORT, SLOT_STYLE } from "@/ui/status";

const INK = "#1F2937";
const MUTED = "#5F6B66";

// 배치도는 항상 화면 폭에 맞춰 줄어든다(가로 스크롤 없음). 폭이 720px보다 좁으면 글자가 읽히지 않으므로
// 자리 이름과 두 글자 상태만 크게 그리고, 자세한 내용은 자리를 눌렀을 때의 상세에서 보여 준다.
const WIDE = "@max-[719px]:hidden";
const NARROW = "@min-[720px]:hidden";

/** 실제 매장의 자리 배치를 그대로 옮긴 배치도. 좌표는 ops.floor 좌표계를 쓴다. */
export function FloorPlan({
  ops,
  now,
  selectedId,
  onSelect,
  selectable,
}: {
  ops: Ops;
  now: number;
  selectedId: string | null;
  onSelect: (slotId: string) => void;
  /** 주면 이 조건에 맞는 자리만 누를 수 있고 나머지는 흐리게 그린다 */
  selectable?: (slot: Slot) => boolean;
}) {
  const { w, h, fixtures } = ops.floor;
  return (
    <div className="@container">
    <svg
      viewBox={`-14 -14 ${w + 28} ${h + 28}`}
      role="group"
      aria-label="자리 배치도"
      className="h-auto w-full"
    >
      <defs>
        <pattern id="kitchen-hatch" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="14" height="14" fill="#EEF1EC" />
          <line x1="0" y1="0" x2="0" y2="14" stroke="#D5DBD3" strokeWidth="5" />
        </pattern>
      </defs>
      <rect width={w} height={h} rx="10" fill="#FFFFFF" stroke={INK} strokeWidth="6" />
      {fixtures.map((f, i) => (
        <FixtureShape key={i} f={f} />
      ))}
      {ops.slots.map((slot) => (
        <SlotShape
          key={slot.id}
          ops={ops}
          slot={slot}
          now={now}
          selected={slot.id === selectedId}
          disabled={selectable ? !selectable(slot) : false}
          onSelect={onSelect}
        />
      ))}
    </svg>
    </div>
  );
}

function FixtureShape({ f }: { f: Fixture }) {
  const cx = f.x + f.w / 2;
  const cy = f.y + f.h / 2;
  switch (f.kind) {
    case "window":
      return (
        <>
          <rect x={f.x} y={f.y - 6} width={f.w} height="12" fill="#BFDBFE" stroke="#60A5FA" strokeWidth="2" />
          {f.label && (
            <>
              <text className={WIDE} x={cx} y={f.y + 40} textAnchor="middle" fontSize="20" fontWeight="600" fill="#3B82F6">
                {f.label}
              </text>
              <text className={NARROW} x={cx} y={f.y + 58} textAnchor="middle" fontSize="40" fontWeight="600" fill="#3B82F6">
                {f.label}
              </text>
            </>
          )}
        </>
      );
    case "entrance":
      return (
        <>
          <rect x={f.x - 6} y={f.y} width="12" height={f.h} fill="#F7F8F5" />
          <text className={WIDE} x={f.x + 26} y={cy + 8} fontSize="22" fontWeight="700" fill={MUTED}>
            {f.label}
          </text>
          <text className={NARROW} x={f.x + 26} y={cy + 14} fontSize="40" fontWeight="700" fill={MUTED}>
            {f.label}
          </text>
        </>
      );
    case "box":
      return (
        <>
          <rect x={f.x} y={f.y} width={f.w} height={f.h} rx="8" fill="#EEF1EC" stroke="#9CA3AF" strokeWidth="2" />
          <text className={WIDE} x={cx} y={cy + 8} textAnchor="middle" fontSize="22" fontWeight="700" fill={MUTED}>
            {f.label}
          </text>
          <text className={NARROW} x={cx} y={cy + 13} textAnchor="middle" fontSize="36" fontWeight="700" fill={MUTED}>
            {f.label}
          </text>
        </>
      );
    case "zone":
      return (
        <>
          <rect x={f.x} y={f.y + 3} width={f.w - 3} height={f.h - 6} fill="url(#kitchen-hatch)" />
          <line x1={f.x} y1={f.y + 3} x2={f.x} y2={f.y + f.h - 3} stroke={INK} strokeWidth="4" />
          <text className={WIDE} x={cx} y={cy + 10} textAnchor="middle" fontSize="28" fontWeight="700" fill={MUTED}>
            {f.label}
          </text>
          <text className={NARROW} x={cx} y={cy + 16} textAnchor="middle" fontSize="48" fontWeight="700" fill={MUTED}>
            {f.label}
          </text>
        </>
      );
  }
}

/** 한글은 한 칸, 영문·숫자·공백은 반 칸 남짓으로 보고 폭(글자 칸 수)에 맞춰 자른다 */
function clip(text: string, cells: number) {
  let used = 0;
  for (let i = 0; i < text.length; i++) {
    used += text.charCodeAt(i) > 0x2e80 ? 1 : 0.55;
    if (used > cells) return `${text.slice(0, Math.max(0, i - 1))}…`;
  }
  return text;
}

function SlotShape({
  ops,
  slot,
  now,
  selected,
  disabled,
  onSelect,
}: {
  ops: Ops;
  slot: Slot;
  now: number;
  selected: boolean;
  disabled: boolean;
  onSelect: (slotId: string) => void;
}) {
  const { x, y, w, h, desk } = slot.layout;
  const st = SLOT_STYLE[slot.status];
  const label = SLOT_LABEL[slot.status];
  const guest = occupant(ops, slot.id);
  const open = openRequests(ops, slot.id).length;
  const room = (w - 28) / 22; // 한 줄에 들어가는 한글 글자 수 (글자 크기 22)

  let line1 = "";
  let line2 = "";
  if (guest) line1 = `${guest.name} · ${guest.partySize}명`;
  else if (slot.status === "blocked") line1 = slot.blockedReason ?? "";
  if (slot.status === "occupied" && slot.since) line2 = fromNow(now, slot.since);
  else if (slot.status === "held" && guest?.scheduledAt) line2 = `${hhmm(guest.scheduledAt)} 예정`;
  else if (slot.status === "cleaning" && slot.since) line2 = fromNow(now, slot.since);

  const perSide = Math.ceil(slot.capacity / 2);

  return (
    <g
      role="button"
      tabIndex={disabled ? -1 : 0}
      aria-disabled={disabled}
      aria-pressed={selected}
      opacity={disabled ? 0.35 : 1}
      aria-label={`${slot.name}, ${label}${guest ? `, ${guest.name} ${guest.partySize}명` : ""}`}
      className={`outline-none [&:focus-visible>.ring]:opacity-100 ${disabled ? "" : "cursor-pointer"}`}
      onClick={() => !disabled && onSelect(slot.id)}
      onKeyDown={(e) => {
        if (!disabled && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          onSelect(slot.id);
        }
      }}
    >
      <rect
        className="ring"
        x={x - 9}
        y={y - 34}
        width={w + 18}
        height={h + 68}
        rx="22"
        fill="none"
        stroke={INK}
        strokeWidth="4"
        opacity={selected ? 1 : 0}
      />
      {desk
        ? // 모니터가 놓인 좌석: 한쪽에 사람 수만큼 모니터, 반대쪽에 의자
          Array.from({ length: slot.capacity }, (_, i) => {
            const cx = x + (w / slot.capacity) * (i + 0.5);
            return (
              <g key={i}>
                <rect x={cx - 24} y={desk === "top" ? y - 15 : y + h + 7} width="48" height="8" rx="3" fill={INK} />
                <rect x={cx - 29} y={desk === "top" ? y + h + 6 : y - 26} width="58" height="20" rx="8" fill="#FFFFFF" stroke={st.stroke} strokeWidth="2" />
              </g>
            );
          })
        : Array.from({ length: perSide }, (_, i) => {
            const cx = x + (w / perSide) * (i + 0.5) - 29;
            return (
              <g key={i}>
                <rect x={cx} y={y - 26} width="58" height="20" rx="8" fill="#FFFFFF" stroke={st.stroke} strokeWidth="2" />
                <rect x={cx} y={y + h + 6} width="58" height="20" rx="8" fill="#FFFFFF" stroke={st.stroke} strokeWidth="2" />
              </g>
            );
          })}
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx="16"
        fill={st.fill}
        stroke={st.stroke}
        strokeWidth="4"
        strokeDasharray={st.dashed ? "10 7" : undefined}
      />
      <g className={WIDE}>
      <text x={x + 14} y={y + 42} fontSize="34" fontWeight="700" fill={INK}>
        {slot.name}
      </text>
      <text x={x + w - 14} y={y + 36} textAnchor="end" fontSize="20" fill={MUTED}>
        {slot.capacity}인
      </text>
      <text x={x + 14} y={y + 72} fontSize="22" fontWeight="700" fill={st.text}>
        {/* 좁은 좌석에는 두 글자 상태 이름을 쓴다 */}
        {w < 150 ? SLOT_SHORT[slot.status] : label}
      </text>
      {line1 && (
        <text x={x + 14} y={y + 106} fontSize="22" fontWeight="600" fill={INK}>
          {clip(line1, room)}
        </text>
      )}
      {line2 && h >= 140 && (
        <text x={x + 14} y={y + 134} fontSize="20" fill={MUTED}>
          {line2}
        </text>
      )}
      {open > 0 && (
        <>
          <circle cx={x + w - 30} cy={y + h - 30} r="18" fill="#D97706" />
          <text x={x + w - 30} y={y + h - 23} textAnchor="middle" fontSize="20" fontWeight="700" fill="#FFFFFF">
            {open}
          </text>
        </>
      )}
      {guest?.caution && (
        <text x={x + w - (open > 0 ? 58 : 14)} y={y + h - 20} textAnchor="end" fontSize="24" fontWeight="700" fill="#B91C1C">
          ⚠
        </text>
      )}
      </g>
      <g className={NARROW}>
        <text x={x + w / 2} y={y + h / 2 + 4} textAnchor="middle" fontSize="60" fontWeight="700" fill={INK}>
          {clip(slot.name, (w - 20) / 60)}
        </text>
        <text x={x + w / 2} y={y + h / 2 + 56} textAnchor="middle" fontSize="42" fontWeight="700" fill={st.text}>
          {SLOT_SHORT[slot.status]}
        </text>
        {open > 0 && (
          <>
            <circle cx={x + w - 8} cy={y + 8} r="32" fill="#D97706" />
            <text x={x + w - 8} y={y + 22} textAnchor="middle" fontSize="40" fontWeight="700" fill="#FFFFFF">
              {open}
            </text>
          </>
        )}
        {guest?.caution && (
          <text x={x + 10} y={y + 50} fontSize="46" fontWeight="700" fill="#B91C1C">
            ⚠
          </text>
        )}
      </g>
    </g>
  );
}

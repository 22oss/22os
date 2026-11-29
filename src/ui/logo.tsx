// 22OS 로고. 숫자와 글자는 글꼴이 아니라 같은 굵기로 그린 도형이다.
// 같은 도형이 docs/brand/22os-logo.svg에 있으니 함께 고친다. 파비콘과 홈 화면 아이콘은 따로 받은 이미지(남색·주황 22)를 쓴다.
const GREEN = "#12A66A";
const TWO = "M1.2 26.8A20 20 0 1 1 34.1 34.1L0 68.3H42";
const TWO_NEXT = "M65.2 26.8A20 20 0 1 1 98.1 34.1L64 68.3H106";
const stroke = { fill: "none", strokeWidth: 15, strokeLinecap: "round", strokeLinejoin: "round" } as const;

/** 말풍선 모양 아이콘 */
export function LogoIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
      <path fill={GREEN} d="M34 0H86A34 34 0 0 1 120 34V78A34 34 0 0 1 86 112H52L22 120L26 108A34 34 0 0 1 0 78V34A34 34 0 0 1 34 0Z" />
      <g transform="translate(29.5 35) scale(.575)" stroke="#fff" {...stroke}>
        <path d={TWO} />
        <path d={TWO_NEXT} />
      </g>
    </svg>
  );
}

/** 글자 "22OS". OS는 주변 글자색을 따른다. */
export function LogoWord({ className }: { className?: string }) {
  return (
    <svg viewBox="-9 -9 240 86.3" className={className} role="img" aria-label="22OS" {...stroke}>
      <g stroke={GREEN}>
        <path d={TWO} />
        <path d={TWO_NEXT} />
      </g>
      <g stroke="currentColor">
        <rect x="128" width="40" height="68.3" rx="20" />
        <path d="M218.05 7.28A17.07 17.07 0 1 0 204.07 34.14A17.07 17.07 0 1 1 190.09 61" />
      </g>
    </svg>
  );
}

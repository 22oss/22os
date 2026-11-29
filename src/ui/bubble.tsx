// 22OS의 한 가지 모티프: 너와 나의 대화. 상대(가게, 22OS)의 말은 왼쪽, 내 말은 오른쪽에 놓는다.
const SHAPE = {
  them: "self-start rounded-3xl rounded-bl-md",
  me: "self-end rounded-3xl rounded-br-md",
};

export function Bubble({
  from,
  tone = "bg-canvas",
  className = "",
  children,
}: {
  from: keyof typeof SHAPE;
  tone?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return <div className={`max-w-[85%] px-4 py-2.5 text-sm leading-relaxed ${SHAPE[from]} ${tone} ${className}`}>{children}</div>;
}

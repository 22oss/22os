import * as cls from "./classes";

/** 숫자 하나를 크게 보여 주는 칸. <dl> 안에 둔다. */
export function Tile({ label, value, sub, alert = false }: { label: string; value: string; sub?: string; alert?: boolean }) {
  return (
    <div className={`${cls.card} flex flex-col gap-1`}>
      <dt className="text-sm text-muted">{label}</dt>
      <dd className={`text-2xl font-extrabold tabular-nums tracking-tight ${alert ? "text-red-700" : ""}`}>{value}</dd>
      {sub && <dd className="text-xs text-muted">{sub}</dd>}
    </div>
  );
}

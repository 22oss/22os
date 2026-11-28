"use client";

import Link from "next/link";
import { useOps } from "./store";

export type TabKey = "visitors" | "slots" | "requests" | "summary";

export function Tabs({ active }: { active: TabKey }) {
  const { ops } = useOps();
  const badge: Record<TabKey, string | null> = {
    visitors: ops
      ? String(ops.visits.filter((v) => v.status !== "left" && v.status !== "canceled").length)
      : null,
    slots: ops
      ? `${ops.slots.filter((s) => s.status === "occupied").length}/${ops.slots.length}`
      : null,
    requests: ops
      ? String(ops.requests.filter((r) => r.status === "received" || r.status === "in_progress").length)
      : null,
    summary: null,
  };
  const tabs: { key: TabKey; href: string; label: string }[] = [
    { key: "visitors", href: "/", label: "오늘 온 손님" },
    { key: "slots", href: "/slots", label: "자리 현황판" },
    { key: "requests", href: "/requests", label: "할 일·요청" },
    { key: "summary", href: "/summary", label: "사장님 요약" },
  ];
  return (
    <nav
      aria-label="화면 전환"
      className="grid grid-cols-2 gap-1.5 rounded-2xl border border-line bg-white p-1.5 tablet:grid-cols-4"
    >
      {tabs.map((t) => {
        const on = t.key === active;
        return (
          <Link
            key={t.key}
            href={t.href}
            aria-current={on ? "page" : undefined}
            className={`flex min-h-11 items-center justify-center gap-1.5 rounded-xl px-2 text-sm font-semibold ${
              on ? "bg-brand text-white" : "text-ink hover:bg-canvas"
            }`}
          >
            {t.label}
            {badge[t.key] && (
              <span
                className={`rounded-full px-1.5 py-0.5 text-xs tabular-nums ${
                  on ? "bg-white/20" : "bg-canvas text-muted"
                }`}
              >
                {badge[t.key]}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}

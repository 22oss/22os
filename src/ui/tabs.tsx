"use client";

import Link from "next/link";
import { useOps } from "./store";

export type TabKey = "visitors" | "slots" | "requests" | "menu" | "texts" | "summary";

export function Tabs({ active }: { active: TabKey }) {
  const { ops, business, labels } = useOps();
  const base = `/admin/${business?.id ?? ""}`;
  const tabs: { key: TabKey; href: string; label: string; badge: string | null }[] = [
    {
      key: "visitors",
      href: base,
      label: "오늘 온 손님",
      badge: ops ? String(ops.visits.filter((v) => ["expected", "late", "arrived", "seated"].includes(v.status)).length) : null,
    },
    {
      key: "slots",
      href: `${base}/slots`,
      label: `${labels.slot} 현황판`,
      badge: ops ? `${ops.slots.filter((s) => s.status === "occupied").length}/${ops.slots.length}` : null,
    },
    {
      key: "requests",
      href: `${base}/requests`,
      label: `할 일·${labels.request}`,
      badge: ops ? String(ops.requests.filter((r) => r.status === "received" || r.status === "in_progress").length) : null,
    },
    { key: "menu", href: `${base}/menu`, label: labels.menu, badge: business ? String(business.menu.length) : null },
    { key: "texts", href: `${base}/texts`, label: "예약 안내", badge: null },
    { key: "summary", href: `${base}/summary`, label: "사장님 요약", badge: null },
  ];
  return (
    <nav
      aria-label="화면 전환"
      className="grid grid-cols-2 gap-1.5 rounded-2xl border border-line bg-surface p-1.5 tablet:grid-cols-3 desktop:grid-cols-6"
    >
      {tabs.map((t) => {
        const on = t.key === active;
        return (
          <Link
            key={t.key}
            href={t.href}
            aria-current={on ? "page" : undefined}
            className={`flex min-h-11 items-center justify-center gap-1.5 rounded-xl px-2 text-center text-sm font-semibold ${
              on ? "bg-brand text-white" : "text-ink hover:bg-canvas"
            }`}
          >
            {t.label}
            {t.badge && (
              <span className={`rounded-full px-1.5 py-0.5 text-xs tabular-nums ${on ? "bg-white/20" : "bg-canvas text-muted"}`}>
                {t.badge}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}

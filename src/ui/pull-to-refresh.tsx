"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { refresh } from "./store";

const TRIGGER = 72; // 이만큼 끌려 내려오면 손을 뗐을 때 새로 고친다

/** 화면 맨 위에서 손가락으로 쓸어내리면 새로 고침 표시가 따라 내려오고, 충분히 당긴 뒤 놓으면 새로 고친다 */
export function PullToRefresh() {
  const router = useRouter();
  const [pull, setPull] = useState(0);
  const [busy, setBusy] = useState(false);
  const start = useRef<number | null>(null);
  const pulled = useRef(0);

  useEffect(() => {
    if (busy) return;
    const onStart = (e: TouchEvent) => {
      start.current = window.scrollY <= 0 && e.touches.length === 1 ? e.touches[0].clientY : null;
      pulled.current = 0;
    };
    const onMove = (e: TouchEvent) => {
      if (start.current === null) return;
      // 내용을 아래로 내려 본 뒤라면 새로 고침이 아니라 그냥 스크롤이다
      if (window.scrollY > 0) {
        start.current = null;
        pulled.current = 0;
        setPull(0);
        return;
      }
      // 손가락이 간 거리의 절반만 따라오게 해 당기는 느낌을 준다
      pulled.current = Math.min(110, Math.max(0, (e.touches[0].clientY - start.current) / 2));
      setPull(pulled.current);
    };
    const onEnd = () => {
      if (start.current === null) return;
      start.current = null;
      setPull(0);
      if (pulled.current < TRIGGER) return;
      setBusy(true);
      refresh();
      router.refresh();
      setTimeout(() => setBusy(false), 800);
    };
    window.addEventListener("touchstart", onStart, { passive: true });
    window.addEventListener("touchmove", onMove, { passive: true });
    window.addEventListener("touchend", onEnd);
    window.addEventListener("touchcancel", onEnd);
    return () => {
      window.removeEventListener("touchstart", onStart);
      window.removeEventListener("touchmove", onMove);
      window.removeEventListener("touchend", onEnd);
      window.removeEventListener("touchcancel", onEnd);
    };
  }, [busy, router]);

  const shown = busy ? TRIGGER : pull;
  return (
    <div
      role="status"
      className="pointer-events-none fixed inset-x-0 top-0 z-30 flex justify-center"
      style={{
        transform: `translateY(${shown - 52}px)`,
        opacity: Math.min(1, shown / 36),
        // 손가락을 따라 내려올 때는 바로 움직이고, 놓았을 때만 부드럽게 돌아간다
        transition: pull > 0 ? "none" : "transform 0.25s ease-out, opacity 0.25s ease-out",
      }}
    >
      <span className="grid size-11 place-items-center rounded-full bg-white shadow-md ring-1 ring-black/5">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          aria-hidden="true"
          className={`size-6 ${pull >= TRIGGER || busy ? "text-brand" : "text-gray-400"} ${busy ? "motion-safe:animate-spin" : ""}`}
          style={busy ? undefined : { transform: `rotate(${pull * 4}deg)` }}
        >
          <path d="M21 12a9 9 0 1 1-6.2-8.56" />
        </svg>
      </span>
      {busy && <span className="sr-only">새로 고치는 중입니다</span>}
    </div>
  );
}

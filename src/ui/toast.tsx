"use client";

import { usePlatform } from "./store";

export function Toast() {
  const { notice } = usePlatform();
  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex justify-center p-4 pb-[calc(4.5rem+env(safe-area-inset-bottom))] desktop:pb-4"
    >
      {notice && (
        <p
          className={`max-w-md rounded-xl px-4 py-3 text-sm font-medium shadow-lg ${
            // 오류 알림은 밝은 화면과 어두운 화면에서 같은 빨강을 쓴다
            notice.bad ? "bg-[#b91c1c] text-white" : "bg-ink text-surface"
          }`}
        >
          {notice.text}
        </p>
      )}
    </div>
  );
}

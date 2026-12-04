"use client";

import { useOnline } from "./online";
import { usePlatform } from "./store";

export function Toast() {
  const { notice } = usePlatform();
  const online = useOnline();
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
          {/* 연결이 끊긴 동안 한 조작이 저장된 것처럼 보이지 않게 한다 (PRD 10장) */}
          {notice.change && !notice.bad && !online && <span className="mt-1 block text-xs opacity-80">연결이 끊긴 상태라 저장되지 않았습니다.</span>}
        </p>
      )}
    </div>
  );
}

/** 모든 화면 맨 위: 연결이 끊겼다는 띠. 오프라인 동작은 하지 않는다 (PRD 10장). */
export function OfflineStrip() {
  const online = useOnline();
  if (online) return null;
  return (
    <p
      role="alert"
      className="sticky top-0 z-30 bg-[#b91c1c] px-4 pb-2 pt-[calc(0.5rem+env(safe-area-inset-top))] text-center text-sm font-semibold text-white"
    >
      인터넷 연결이 끊겼습니다. 다시 연결될 때까지 바꾼 내용은 저장되지 않습니다.
    </p>
  );
}

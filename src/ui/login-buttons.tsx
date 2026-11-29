"use client";

import { logIn, LOGINS, usePlatform } from "./store";

/** 켜 둔 로그인 방법마다 버튼 하나. 켜 둔 것이 없거나 이미 로그인했으면 아무것도 그리지 않는다. */
export function LoginButtons() {
  const { account, logins } = usePlatform();
  if (account || logins.length === 0) return null;
  return (
    <div className="flex flex-col gap-2">
      {logins.map((how) => (
        <button
          key={how}
          type="button"
          onClick={() => void logIn(how)}
          className={`min-h-12 rounded-xl px-4 font-semibold ${how === "kakao" ? "bg-[#FEE500] text-[#191919]" : "border border-line bg-surface"}`}
        >
          {LOGINS[how]}로 로그인
        </button>
      ))}
    </div>
  );
}

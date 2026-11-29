"use client";

import { logIn, LOGINS, usePlatform } from "./store";

/** 구글의 "G" 로고. 구글 로그인 버튼 지침에 따라 색과 모양을 바꾸지 않고 그대로 쓴다. */
function GoogleLogo() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" className="size-5 shrink-0">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}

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
          className={`flex min-h-12 items-center justify-center gap-2.5 rounded-xl px-4 font-semibold ${how === "kakao" ? "bg-[#FEE500] text-[#191919]" : "border border-line bg-surface"}`}
        >
          {how === "google" && <GoogleLogo />}
          {/* 구글 버튼은 지침대로 "Google"이라고 적는다 */}
          {how === "google" ? "Google로 로그인" : `${LOGINS[how]}로 로그인`}
        </button>
      ))}
    </div>
  );
}

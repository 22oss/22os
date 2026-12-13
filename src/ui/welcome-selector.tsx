"use client";

// 사이트 전체의 첫 화면 분기 (WelcomeSelector, 사용설명서 1번). 손님·사장님 구분 없이 처음 온 기기에 가장 먼저 뜬다.
// 메인 화면과 떨어져 있어 WELCOME_ON(mode-script.ts) 하나로 떼었다 붙였다 한다.
// 같은 예약 데이터와 같은 상태·잠금 로직을 쓰고, 어느 화면(UI)으로 들어갈지만 정한다.
import { setAdminMode, useAdminMode, type AdminMode } from "./admin-mode";
import { Icon } from "./icons";
import { Logo } from "./logo";
import { WELCOME_ON } from "./mode-script";

const card = "flex min-h-[120px] w-full items-center gap-4 rounded-2xl border-2 border-line bg-surface p-5 text-left hover:border-brand focus-visible:border-brand focus-visible:outline-none";

/**
 * 처음 들어왔을 때 어떤 화면으로 볼지 고른다. 누르면 isSeniorMode를 저장하고 바로 들어간다.
 * 루트 layout에 늘 들어 있고, 보일지는 globals.css가 <html data-mode>로 정한다. 그래서 화면을 그리기 전에 정해져 번쩍이지 않는다.
 */
export function WelcomeSelector() {
  return (
    <div role="dialog" aria-modal="true" aria-labelledby="welcome-title" className="welcome fixed inset-0 z-40 overflow-y-auto bg-canvas">
      <div className="flex min-h-full flex-col">
        {/* 로고는 본문과 떼어 머리글 왼쪽에 둔다. 높이만 정하고 너비는 비율대로 따라간다 */}
        <header className="px-5 py-4 tablet:px-8">
          <Logo className="h-10" />
        </header>
        <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center gap-8 break-keep px-5 pb-12">
          <div className="flex flex-col gap-2 text-center">
            <h1 id="welcome-title" className="text-[28px] font-extrabold leading-snug">
              반갑습니다!
            </h1>
            <p className="text-lg text-muted">사용하기 편한 화면을 선택해 주세요</p>
          </div>
          {/* 넓은 화면(768px 이상)에서는 나란히, 좁은 화면에서는 세로로 쌓아 잘못 누르지 않게 한다 */}
          <div className="grid gap-4 min-[48rem]:grid-cols-2">
            <button type="button" className={card} onClick={() => setAdminMode("normal")}>
              <Icon name="grid" className="size-10 shrink-0 text-muted" />
              <span className="flex flex-col gap-1">
                <span className="text-[22px] font-bold">일반 상세 모드</span>
                <span className="text-base text-muted">예약과 관리 기능을 자세히 확인해요</span>
              </span>
            </button>
            <button type="button" className={card} onClick={() => setAdminMode("senior")}>
              <Icon name="search" className="size-12 shrink-0 text-brand" />
              <span className="flex flex-col gap-1">
                <span className="text-[27px] font-bold">큰글씨 간편 모드</span>
                <span className="text-lg text-muted">큰 글씨와 큼직한 버튼으로 바쁠 때도 빠르게 확인해요</span>
              </span>
            </button>
          </div>
          <p className="text-center text-sm text-muted">
            선택한 모드는 다음 방문에도 기억됩니다.
            <br />
            화면 위쪽 [모드 바꾸기]로 언제든 바꿀 수 있어요.
          </p>
        </div>
      </div>
    </div>
  );
}

/** 위쪽 [모드 바꾸기]: 첫 화면을 다시 띄워 고르게 한다. 첫 화면을 떼어 냈으면 다른 모드로 바로 바꾼다. */
export function changeMode(now: AdminMode) {
  setAdminMode(WELCOME_ON ? "unset" : now === "senior" ? "normal" : "senior");
}

/** 손님 화면과 관리자 화면 머리글의 [모드 바꾸기]. 큰글씨 간편 모드의 업체 화면은 머리글을 덮으므로 자기 버튼을 따로 둔다. */
export function ModeButton() {
  const mode = useAdminMode();
  return (
    <button
      type="button"
      className="shrink-0 rounded-full border border-line bg-surface px-3 py-1.5 text-sm font-semibold hover:border-brand"
      onClick={() => changeMode(mode === "senior" ? "senior" : "normal")}
    >
      모드 바꾸기
    </button>
  );
}

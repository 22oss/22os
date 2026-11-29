"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Icon } from "@/ui/icons";
import { askInstall, useInstall } from "@/ui/install";
import pkg from "../../../../package.json";

const row = "flex min-h-14 w-full items-center gap-3 px-4 text-left";

export function Settings() {
  const router = useRouter();
  const [info, setInfo] = useState(false);
  const [guide, setGuide] = useState(false);
  const install = useInstall();
  const taps = useRef({ count: 0, last: 0 });

  // 정보를 2초 안에 이어서 다섯 번 누르면 관리자 로그인이 열린다. 손님에게는 보이지 않는 입구다.
  const onInfo = () => {
    const t = Date.now();
    taps.current = { count: t - taps.current.last < 2000 ? taps.current.count + 1 : 1, last: t };
    setInfo(true);
    if (taps.current.count >= 5) {
      taps.current.count = 0;
      router.push("/admin/login");
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-4">
      <div className="flex items-center gap-1">
        <Link href="/my" aria-label="마이로 돌아가기" className="-ml-3 grid size-11 place-items-center rounded-full text-muted hover:bg-white hover:text-ink">
          <Icon name="chevron" className="size-6 rotate-180" />
        </Link>
        <h1 className="text-2xl font-extrabold tracking-tight">설정</h1>
      </div>

      {/* 이미 홈 화면에서 연 경우에는 보이지 않는다 */}
      {install && install !== "installed" && (
        <div className="overflow-hidden rounded-2xl border border-line bg-white">
          <button
            type="button"
            aria-expanded={install === "ready" ? undefined : guide}
            onClick={() => {
              // 브라우저가 설치 창을 내주면 바로 띄우고, 아니면 직접 추가하는 순서를 보여 준다
              if (!askInstall()) setGuide(!guide);
            }}
            className={`${row} hover:bg-canvas`}
          >
            <Icon name="home" className="size-5 text-muted" />
            <span className="flex-1 font-medium">홈 화면에 추가</span>
            <span className="text-sm text-muted">앱처럼 바로 열기</span>
          </button>
          {guide && install !== "ready" && (
            <ol className="list-decimal border-t border-line py-3 pl-9 pr-4 text-sm leading-relaxed text-muted">
              {install === "ios" ? (
                <>
                  <li>Safari에서 이 페이지를 엽니다.</li>
                  <li>공유 버튼(네모에서 화살표가 위로 나가는 모양)을 누릅니다.</li>
                  <li>&ldquo;홈 화면에 추가&rdquo;를 고릅니다.</li>
                </>
              ) : (
                <>
                  <li>브라우저의 메뉴(주소창 옆 점 세 개)를 엽니다.</li>
                  <li>&ldquo;홈 화면에 추가&rdquo; 또는 &ldquo;앱 설치&rdquo;를 고릅니다.</li>
                </>
              )}
            </ol>
          )}
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-line bg-white">
        <button type="button" aria-expanded={info} onClick={onInfo} className={`${row} hover:bg-canvas`}>
          <Icon name="info" className="size-5 text-muted" />
          <span className="flex-1 font-medium">정보</span>
          <span className="text-sm tabular-nums text-muted">버전 {pkg.version}</span>
        </button>
        {info && (
          <div className="border-t border-line px-4 py-3 text-sm leading-relaxed text-muted">
            <p>22OS는 손님과 가게를 예약으로 잇는 플랫폼입니다.</p>
            <p>지금은 예시 데이터로 동작해, 예약과 저장한 곳은 새로 고치면 사라집니다.</p>
          </div>
        )}
      </div>
    </div>
  );
}

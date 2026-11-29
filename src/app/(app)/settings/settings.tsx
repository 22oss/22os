"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ROLE_LABEL } from "@/domain/roles";
import * as cls from "@/ui/classes";
import { Icon, type IconName } from "@/ui/icons";
import { askInstall, useInstall } from "@/ui/install";
import { LoginButtons } from "@/ui/login-buttons";
import { LOGINS, logOut, say, usePlatform, type Login } from "@/ui/store";
import { setTheme, THEMES, useTheme, type Theme } from "@/ui/theme";
import pkg from "../../../../package.json";

const row = "flex min-h-14 w-full items-center gap-3 px-4 text-left";
const box = "overflow-hidden rounded-2xl border border-line bg-surface";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="px-1 text-sm font-bold text-muted">{title}</h2>
      {children}
    </section>
  );
}

function Row({ icon, label, value, onClick, expanded }: { icon: IconName; label: string; value?: string; onClick: () => void; expanded?: boolean }) {
  return (
    <button type="button" aria-expanded={expanded} onClick={onClick} className={`${row} hover:bg-canvas`}>
      <Icon name={icon} className="size-5 text-muted" />
      <span className="flex-1 font-medium">{label}</span>
      {value && <span className="text-sm text-muted">{value}</span>}
    </button>
  );
}

export function Settings() {
  const router = useRouter();
  const { account, logins, session } = usePlatform();
  const theme = useTheme();
  const install = useInstall();
  const [info, setInfo] = useState(false);
  const [guide, setGuide] = useState(false);
  const taps = useRef({ count: 0, last: 0 });
  // 계정에 DB가 준 권한(총관리자, 사업주)
  const role = session?.account ? session.role : null;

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

  // 기기의 공유 창을 띄우고, 없는 브라우저에서는 주소를 복사한다
  const share = async () => {
    const url = window.location.origin;
    try {
      if (navigator.share) await navigator.share({ title: "22OS", text: "가게를 찾고 예약하는 22OS", url });
      else {
        await navigator.clipboard.writeText(url);
        say("주소를 복사했습니다.");
      }
    } catch (error) {
      // 공유 창을 그냥 닫은 것은 실패가 아니다
      if ((error as Error).name !== "AbortError") say("공유하지 못했습니다. 주소창의 주소를 복사해 주세요.", true);
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-6">
      <div className="flex items-center gap-1">
        <Link href="/my" aria-label="마이로 돌아가기" className="-ml-3 grid size-11 place-items-center rounded-full text-muted hover:bg-surface hover:text-ink">
          <Icon name="chevron" className="size-6 rotate-180" />
        </Link>
        <h1 className="text-2xl font-extrabold tracking-tight">설정</h1>
      </div>

      <Section title="계정">
        <div className={`${box} flex flex-col gap-3 p-4`}>
          {account ? (
            <>
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-bold">
                    {account.name} 님{role && <span className="ml-2 rounded-md bg-brand-soft px-1.5 py-0.5 align-middle text-xs font-bold text-brand">{ROLE_LABEL[role]}</span>}
                  </p>
                  <p className="text-sm text-muted">{account.via && account.via in LOGINS ? `${LOGINS[account.via as Login]} 계정으로 로그인했습니다.` : "로그인했습니다."}</p>
                </div>
                <button type="button" className={`${cls.plain} shrink-0`} onClick={() => void logOut()}>
                  로그아웃
                </button>
              </div>
              {role && (
                <Link href="/admin" className={`${cls.primary} inline-flex items-center justify-center`}>
                  관리자 화면 열기
                </Link>
              )}
              <p className="text-xs text-muted">예약과 저장한 곳을 계정에 묶는 것은 준비 중입니다. 지금은 이 기기에서 넣은 것만 보입니다. 계정을 지우려면 운영자에게 알려 주세요.</p>
            </>
          ) : logins.length > 0 ? (
            <>
              <p className="text-sm text-muted">로그인하지 않았습니다. 지금은 이 기기에서 넣은 예약과 저장한 곳만 보입니다.</p>
              <LoginButtons />
            </>
          ) : (
            <p className="text-sm text-muted">로그인은 준비 중입니다.</p>
          )}
        </div>
      </Section>

      <Section title="화면">
        <div className={`${box} flex flex-col gap-3 p-4`}>
          <div role="radiogroup" aria-label="화면 밝기" className="grid grid-cols-3 gap-2">
            {(Object.keys(THEMES) as Theme[]).map((t) => (
              <button
                key={t}
                type="button"
                role="radio"
                aria-checked={theme === t}
                onClick={() => setTheme(t)}
                className={`min-h-11 rounded-xl border px-2 text-sm font-semibold ${theme === t ? "border-brand bg-brand-soft text-brand" : "border-line bg-surface"}`}
              >
                {THEMES[t]}
              </button>
            ))}
          </div>
          <label className="flex items-center justify-between gap-3 text-sm">
            <span className="shrink-0 font-medium">언어</span>
            {/* 화면의 글이 아직 한국어로만 쓰여 있어 다른 언어는 고를 수 없다 */}
            <select aria-label="언어" defaultValue="ko" className="min-h-11 rounded-xl border border-line bg-surface px-3 text-sm">
              <option value="ko">한국어</option>
              <option value="en" disabled>
                English (준비 중)
              </option>
            </select>
          </label>
        </div>
      </Section>

      <Section title="앱">
        <div className={`${box} divide-y divide-line`}>
          {/* 이미 홈 화면에서 연 경우에는 보이지 않는다 */}
          {install && install !== "installed" && (
            <div>
              <Row
                icon="home"
                label="홈 화면에 추가"
                value="앱처럼 바로 열기"
                expanded={install === "ready" ? undefined : guide}
                // 브라우저가 설치 창을 내주면 바로 띄우고, 아니면 직접 추가하는 순서를 보여 준다
                onClick={() => !askInstall() && setGuide(!guide)}
              />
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
          <Row icon="heart" label="22OS 알리기" value="주소 공유" onClick={() => void share()} />
          <Row icon="clock" label="새 버전 확인" value="다시 불러오기" onClick={() => window.location.reload()} />
          <div>
            <Row icon="info" label="정보" value={`버전 ${pkg.version}`} expanded={info} onClick={onInfo} />
            {info && (
              <div className="border-t border-line px-4 py-3 text-sm leading-relaxed text-muted">
                <p>22OS는 손님과 가게를 예약으로 잇는 플랫폼입니다.</p>
                <p>가게 정보는 서버에서 읽고, 예약과 저장한 곳은 아직 이 기기에만 있어 새로 고치면 사라집니다.</p>
              </div>
            )}
          </div>
        </div>
      </Section>
    </div>
  );
}

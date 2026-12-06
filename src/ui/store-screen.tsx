"use client";

import Link from "next/link";
import { KINDS } from "@/domain/business";
import { bookingClosed, dayClosed, pausedUntil } from "@/domain/ops";
import { canManage, canManagePlatform } from "@/domain/roles";
import { NoAccess } from "./admin-gate";
import { useAdminMode } from "./admin-mode";
import { OfflineBackup } from "./backup";
import * as cls from "./classes";
import { hhmm } from "./format";
import { SeniorView } from "./senior";
import { BusinessId, useDispatch, useOps, usePlatform } from "./store";
import { Tabs, type TabKey } from "./tabs";
import { changeMode, WELCOME_ON, WelcomeSelector } from "./welcome-selector";

/** 업체 하나의 화면 틀: 업체 이름, 화면 탭, 그 아래 내용. 모든 업종이 같은 틀을 쓴다. */
export function StoreScreen({ storeId, tab, children }: { storeId: string; tab: TabKey; children: React.ReactNode }) {
  return (
    <BusinessId value={storeId}>
      <Frame tab={tab}>{children}</Frame>
    </BusinessId>
  );
}

function Frame({ tab, children }: { tab: TabKey; children: React.ReactNode }) {
  const { business, ops, now, ready } = useOps();
  const dispatch = useDispatch();
  const { session } = usePlatform();
  const mode = useAdminMode();
  // 오늘을 통째로 막았거나, 큰글씨 화면에서 한 시간을 막았다. 다시 열면 둘 다 풀린다.
  const closed = ops ? bookingClosed(ops, now) : false;
  const dayOff = ops ? dayClosed(ops, now) : false;
  const until = ops && !dayOff ? pausedUntil(ops, now) : null;
  if (!ready || mode === null) return <p className={`${cls.card} p-8 text-center text-sm text-muted`}>불러오는 중입니다.</p>;
  if (business && !canManage(session, business.id)) return <NoAccess signedIn={session !== null} />;
  if (!business)
    return (
      <div className={`${cls.card} flex flex-col items-center gap-3 p-8 text-center`}>
        <p className="font-semibold">이 주소의 업체를 찾을 수 없습니다.</p>
        <p className="text-sm text-muted">
          지금은 예시 데이터라, 새로 추가한 업체는 페이지를 새로 고치면 사라집니다.
        </p>
        <Link href="/admin" className={`${cls.primary} inline-flex items-center`}>
          업체 목록으로
        </Link>
      </div>
    );
  // 처음 들어온 기기에서는 어떤 화면으로 볼지 먼저 묻는다 (사용설명서 1번). 첫 화면을 떼어 내면 일반 화면으로 연다.
  if (mode === "unset" && WELCOME_ON) return <WelcomeSelector />;
  if (mode === "senior") return <SeniorView />;
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h1 className="text-lg font-bold">{business.name}</h1>
          <span className="rounded-full bg-brand-soft px-2.5 py-0.5 text-xs font-semibold text-brand">
            {KINDS[business.kind].name}
          </span>
          {closed && (
            <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-semibold text-red-700">
              {until ? `${hhmm(until)}까지 앱 예약 막힘` : "오늘 앱 예약 막힘"}
            </span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-4 text-sm font-semibold text-muted">
          {/* 붐빌 때 오늘의 앱 예약만 막는다. 직원이 직접 넣는 예약과 내일 이후의 예약은 그대로 받는다. */}
          <button
            type="button"
            className={closed ? cls.primary : cls.plain}
            onClick={() =>
              dispatch(
                { type: closed ? "open_booking" : "close_booking" },
                closed ? "앱 예약을 다시 열었습니다." : "오늘 앱 예약을 막았습니다. 내일은 저절로 다시 열립니다.",
              )
            }
          >
            {closed ? (dayOff ? "오늘 예약 다시 열기" : "앱 예약 다시 열기") : "오늘 예약 막기"}
          </button>
          <button type="button" className={cls.plain} onClick={() => changeMode("normal")}>
            모드 바꾸기
          </button>
          <Link href={`/store/${business.id}`} className="underline underline-offset-4">
            손님 화면에서 보기
          </Link>
          {/* 가게 사진과 배너를 준비하는 사업주가 여기서 바로 본다 */}
          <Link href={`/admin/images?from=${business.id}`} className="underline underline-offset-4">
            이미지 가이드
          </Link>
          {canManagePlatform(session) && (
            <Link href="/admin" className="underline underline-offset-4">
              업체 목록
            </Link>
          )}
        </div>
      </div>
      <OfflineBackup />
      <Tabs active={tab} />
      {children}
    </>
  );
}

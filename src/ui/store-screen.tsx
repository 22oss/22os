"use client";

import Link from "next/link";
import { KINDS } from "@/domain/business";
import * as cls from "./classes";
import { BusinessId, useOps } from "./store";
import { Tabs, type TabKey } from "./tabs";

/** 업체 하나의 화면 틀: 업체 이름, 화면 탭, 그 아래 내용. 모든 업종이 같은 틀을 쓴다. */
export function StoreScreen({ storeId, tab, children }: { storeId: string; tab: TabKey; children: React.ReactNode }) {
  return (
    <BusinessId value={storeId}>
      <Frame tab={tab}>{children}</Frame>
    </BusinessId>
  );
}

function Frame({ tab, children }: { tab: TabKey; children: React.ReactNode }) {
  const { business, ready } = useOps();
  if (!ready) return <p className={`${cls.card} p-8 text-center text-sm text-muted`}>불러오는 중입니다.</p>;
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
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h1 className="text-lg font-bold">{business.name}</h1>
          <span className="rounded-full bg-brand-soft px-2.5 py-0.5 text-xs font-semibold text-brand">
            {KINDS[business.kind].name}
          </span>
        </div>
        <div className="flex gap-4 text-sm font-semibold text-muted">
          <Link href={`/store/${business.id}`} className="underline underline-offset-4">
            손님 화면에서 보기
          </Link>
          <Link href="/admin" className="underline underline-offset-4">
            업체 목록
          </Link>
        </div>
      </div>
      <Tabs active={tab} />
      {children}
    </>
  );
}

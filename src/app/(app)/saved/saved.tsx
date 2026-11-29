"use client";

import Link from "next/link";
import * as cls from "@/ui/classes";
import { CardGrid, Loading } from "@/ui/shop";
import { usePlatform } from "@/ui/store";

/** 저장한 가게만 따로 모아 본다 */
export function Saved() {
  const { entries, saved } = usePlatform();
  if (!entries) return <Loading />;
  // 가장 최근에 저장한 곳이 위로 온다
  const list = [...saved].reverse().flatMap((id) => entries.find((e) => e.business.id === id) ?? []);
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-extrabold tracking-tight">저장한 곳</h1>
      {list.length > 0 ? (
        <CardGrid entries={list} />
      ) : (
        <div className="flex flex-col items-center gap-3 rounded-2xl bg-surface p-8 text-center">
          <p className="font-semibold">아직 저장한 곳이 없습니다.</p>
          <p className="text-sm text-muted">가게의 하트를 누르면 여기에 모입니다.</p>
          <Link href="/category/all" className={`${cls.primary} inline-flex items-center`}>
            가게 둘러보기
          </Link>
        </div>
      )}
    </div>
  );
}

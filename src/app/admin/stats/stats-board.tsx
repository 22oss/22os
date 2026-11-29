"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { KINDS } from "@/domain/business";
import { canManagePlatform, type Member } from "@/domain/roles";
import { platformStats } from "@/domain/summary";
import { BackLink, NoAccess } from "@/ui/admin-gate";
import * as cls from "@/ui/classes";
import { listMembers, usePlatform } from "@/ui/store";
import { Tile } from "@/ui/tile";

const num = "px-3 py-2.5 text-right tabular-nums";

/** 전체 통계: 모든 업체의 예약, 방문, 리뷰, 판매를 합쳐서 본다 (총관리자) */
export function StatsBoard() {
  const { entries, session, now } = usePlatform();
  const [members, setMembers] = useState<Member[] | null>(null);
  const real = canManagePlatform(session) && session?.account === true;
  useEffect(() => {
    if (real) void listMembers().then(setMembers);
  }, [real]);

  if (!canManagePlatform(session)) return <NoAccess signedIn={session !== null} />;
  if (!entries) return <p className={`${cls.card} p-8 text-center text-sm text-muted`}>통계를 불러오는 중입니다.</p>;
  const { stores, total } = platformStats(entries, now);
  const count = (role: Member["role"]) => members?.filter((m) => m.role === role).length ?? 0;

  return (
    <div className="flex flex-col gap-4">
      <BackLink />
      <section className={`${cls.card} flex flex-col gap-1`}>
        <h1 className="text-lg font-bold">전체 통계</h1>
        <p className="text-sm text-muted">22OS에 올라와 있는 모든 업체를 합친 숫자입니다. 예약과 방문은 아직 예시 데이터로 셉니다.</p>
      </section>

      <dl className="grid grid-cols-2 gap-3 desktop:grid-cols-4">
        <Tile label="업체" value={`${total.stores}곳`} />
        <Tile
          label="가입 계정"
          value={members ? `${members.length}명` : "–"}
          sub={members ? `사업주 ${count("owner")}명, 총관리자 ${count("super")}명` : "총관리자 계정으로 로그인하면 보입니다"}
        />
        <Tile label="오늘 예약" value={`${total.todayReserved}건`} sub={`${total.todayPeople}명`} />
        <Tile label="오늘 방문" value={`${total.todayCame}건`} sub="도착했거나 이용 중이거나 다녀간 손님" />
        <Tile label="오늘 노쇼와 취소" value={`${total.noShow + total.canceled}건`} sub={`노쇼 ${total.noShow}건, 취소 ${total.canceled}건`} alert={total.noShow > 0} />
        <Tile label="앞으로 7일 예약" value={`${total.weekReserved}건`} sub={`${total.weekPeople}명`} />
        <Tile label="리뷰" value={`${total.reviews}개`} sub={total.reviews ? `평균 별점 ${total.rating.toFixed(1)}` : undefined} />
        <Tile label="메뉴 판매" value={`${total.sold.toLocaleString("ko-KR")}개`} />
      </dl>

      <section aria-labelledby="stats-stores" className={`${cls.card} flex flex-col gap-3`}>
        <h2 id="stats-stores" className="text-lg font-bold">
          업체별
        </h2>
        {/* 휴대폰에서는 표를 옆으로 밀어서 본다 */}
        <div className="overflow-x-auto" tabIndex={0} role="region" aria-labelledby="stats-stores">
          <table className="w-full min-w-[46rem] border-collapse text-sm">
            <thead>
              <tr className="border-b border-line text-muted">
                <th scope="col" className="px-3 py-2.5 text-left font-semibold">
                  업체
                </th>
                {["오늘 예약", "오늘 방문", "노쇼", "취소", "7일 예약", "리뷰", "별점", "메뉴 판매"].map((h) => (
                  <th key={h} scope="col" className="px-3 py-2.5 text-right font-semibold">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {stores.map((s) => (
                <tr key={s.id} className="border-b border-line">
                  <th scope="row" className="px-3 py-2.5 text-left font-semibold">
                    <Link href={`/admin/${s.id}/summary`} className="underline underline-offset-4">
                      {s.name}
                    </Link>
                    <span className="block text-xs font-normal text-muted">{KINDS[s.kind]?.name}</span>
                  </th>
                  <td className={num}>
                    {s.todayReserved}건 <span className="text-muted">{s.todayPeople}명</span>
                  </td>
                  <td className={num}>{s.todayCame}건</td>
                  <td className={`${num} ${s.noShow > 0 ? "font-semibold text-red-700" : ""}`}>{s.noShow}</td>
                  <td className={num}>{s.canceled}</td>
                  <td className={num}>
                    {s.weekReserved}건 <span className="text-muted">{s.weekPeople}명</span>
                  </td>
                  <td className={num}>{s.reviews}</td>
                  <td className={num}>{s.reviews ? s.rating.toFixed(1) : "–"}</td>
                  <td className={num}>{s.sold.toLocaleString("ko-KR")}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="font-bold">
                <th scope="row" className="px-3 py-2.5 text-left">
                  합계
                </th>
                <td className={num}>
                  {total.todayReserved}건 <span className="font-normal text-muted">{total.todayPeople}명</span>
                </td>
                <td className={num}>{total.todayCame}건</td>
                <td className={num}>{total.noShow}</td>
                <td className={num}>{total.canceled}</td>
                <td className={num}>
                  {total.weekReserved}건 <span className="font-normal text-muted">{total.weekPeople}명</span>
                </td>
                <td className={num}>{total.reviews}</td>
                <td className={num}>{total.reviews ? total.rating.toFixed(1) : "–"}</td>
                <td className={num}>{total.sold.toLocaleString("ko-KR")}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </section>
    </div>
  );
}

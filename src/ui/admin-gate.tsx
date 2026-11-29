"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ROLE_LABEL } from "@/domain/roles";
import * as cls from "./classes";
import { monthDay } from "./format";
import { Icon } from "./icons";
import { signOut, usePlatform } from "./store";

/** 관리자 화면 헤더의 로그인 상태 */
export function AdminSession() {
  const { session } = usePlatform();
  const router = useRouter();
  if (!session) return null;
  return (
    <div className="flex flex-wrap items-center gap-3 text-sm">
      <span className="font-semibold">
        <span className="mr-1.5 rounded-md bg-brand-soft px-1.5 py-0.5 text-xs font-bold text-brand">{ROLE_LABEL[session.role]}</span>
        {session.name}
      </span>
      <button
        type="button"
        className="font-semibold text-muted underline underline-offset-4"
        onClick={() => {
          signOut();
          router.push("/admin/login");
        }}
      >
        로그아웃
      </button>
    </div>
  );
}

/**
 * 공지 띠. 관리자 화면 맨 위, 헤더 바로 아래에 가장 최근 공지의 제목을 한 줄로 보여 주고, 누르면 공지사항으로 간다.
 * 공지사항 화면에서는 같은 내용이 바로 아래에 있으므로 띄우지 않는다.
 */
export function NoticeStrip() {
  const { session, announcements } = usePlatform();
  const path = usePathname();
  if (!session || path === "/admin/notices") return null;
  const latest = announcements[0];
  // 공지가 없으면 사업주에게는 아무것도 띄우지 않고, 공지를 올릴 수 있는 총관리자에게만 길을 보여 준다
  if (!latest && session.role !== "super") return null;
  return (
    <Link href="/admin/notices" className="flex min-h-12 items-center gap-3 rounded-2xl border border-brand/30 bg-brand-soft px-4 py-2.5 hover:border-brand">
      <span className="shrink-0 rounded-md bg-brand px-2 py-0.5 text-xs font-bold text-white">공지</span>
      {latest ? (
        <span className="min-w-0 flex-1">
          <span className="block truncate font-semibold">{latest.title}</span>
          <span className="block text-xs text-muted tabular-nums">{monthDay(latest.createdAt)}에 올림</span>
        </span>
      ) : (
        <span className="min-w-0 flex-1 text-sm text-muted">올린 공지가 없습니다. 사업주들에게 알릴 내용을 올려 보세요.</span>
      )}
      <span className="flex shrink-0 items-center gap-0.5 text-sm font-semibold text-brand">
        {latest ? `전체 ${announcements.length}건` : "공지 올리기"}
        <Icon name="chevron" className="size-4" />
      </span>
    </Link>
  );
}

/** 상위 화면으로 돌아가는 버튼. 관리자 화면의 하위 페이지 맨 위에 둔다. */
export function BackLink({ href = "/admin", children = "관리자 홈으로 돌아가기" }: { href?: string; children?: React.ReactNode }) {
  return (
    <Link href={href} className="inline-flex min-h-11 items-center gap-1 self-start rounded-xl border border-line bg-surface pl-2 pr-4 text-sm font-semibold hover:bg-canvas">
      <Icon name="chevron" className="size-5 rotate-180" />
      {children}
    </Link>
  );
}

/** 권한이 없을 때 보여 주는 안내 */
export function NoAccess({ signedIn }: { signedIn: boolean }) {
  return (
    <div className={`${cls.card} mx-auto flex w-full max-w-md flex-col items-center gap-3 p-8 text-center`}>
      <p className="font-semibold">{signedIn ? "이 화면을 볼 권한이 없습니다." : "관리자 로그인이 필요합니다."}</p>
      <p className="text-sm text-muted">
        {signedIn ? "사업주는 자기 업체의 화면만 볼 수 있습니다." : "총관리자나 사업주 계정으로 로그인해 주세요."}
      </p>
      <Link href="/admin/login" className={`${cls.primary} inline-flex items-center`}>
        {signedIn ? "다른 계정으로 로그인" : "로그인하러 가기"}
      </Link>
    </div>
  );
}

/** 계정 명단과 이력은 DB가 총관리자 계정인지 확인하고 준다. 비밀번호 없는 예시 로그인에는 대신 이 안내를 보여 준다. */
export function NeedAccount() {
  return (
    <div className={`${cls.card} flex flex-col items-start gap-3`}>
      <p className="text-sm">이 내용은 예시 로그인으로는 볼 수 없습니다. 총관리자 권한이 있는 계정으로 로그인해 주세요.</p>
      <Link href="/my" className={`${cls.primary} inline-flex items-center`}>
        로그인하러 가기
      </Link>
    </div>
  );
}

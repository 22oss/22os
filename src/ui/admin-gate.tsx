"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ROLE_LABEL } from "@/domain/roles";
import * as cls from "./classes";
import { signOut, usePlatform } from "./store";

/** 관리자 화면 헤더의 로그인 상태 */
export function AdminSession() {
  const { session } = usePlatform();
  const router = useRouter();
  if (!session) return null;
  return (
    <div className="flex items-center gap-3 text-sm">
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

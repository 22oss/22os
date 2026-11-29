"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import * as cls from "@/ui/classes";
import { signIn, usePlatform } from "@/ui/store";

/**
 * 예시 계정으로 역할을 골라 들어간다. 비밀번호가 없으므로 보안 장치가 아니라 권한별 화면을 보기 위한 것이다.
 * 계정 로그인(소셜 로그인)이 붙으면 이 화면이 실제 로그인으로 바뀐다.
 */
export function AdminLogin() {
  const { entries } = usePlatform();
  const router = useRouter();

  return (
    <section className={`${cls.card} mx-auto flex w-full max-w-md flex-col gap-5 p-6`}>
      <div className="flex flex-col gap-1">
        <h1 className="text-xl font-bold">관리자 로그인</h1>
        <p className="text-sm text-muted">총관리자와 사업주가 쓰는 화면입니다.</p>
      </div>
      <p className="rounded-xl bg-canvas p-3 text-sm">
        지금은 예시 계정입니다. 비밀번호 없이 역할을 골라 들어가며, 실제 계정 로그인은 준비 중입니다.
      </p>

      <div className="flex flex-col gap-2">
        <h2 className="text-sm font-bold">총관리자</h2>
        <p className="text-sm text-muted">모든 업체를 보고, 업체를 추가합니다.</p>
        <button
          type="button"
          className={cls.primary}
          onClick={() => {
            signIn({ role: "super", name: "플랫폼 운영자", businessIds: [] });
            router.push("/admin");
          }}
        >
          총관리자로 들어가기
        </button>
      </div>

      <form
        className="flex flex-col gap-2 border-t border-line pt-5"
        onSubmit={(e) => {
          e.preventDefault();
          const id = String(new FormData(e.currentTarget).get("business") ?? "");
          const business = entries?.find((x) => x.business.id === id)?.business;
          if (!business) return;
          signIn({ role: "owner", name: `${business.name} 사장님`, businessIds: [business.id] });
          router.push(`/admin/${business.id}`);
        }}
      >
        <h2 className="text-sm font-bold">사업주</h2>
        <p className="text-sm text-muted">자기 업체의 손님, 자리, 메뉴, 결산만 봅니다.</p>
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-muted">업체</span>
          <select name="business" required className={cls.field}>
            {(entries ?? []).map(({ business }) => (
              <option key={business.id} value={business.id}>
                {business.name}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className={cls.plain} disabled={!entries}>
          사업주로 들어가기
        </button>
      </form>

      <Link href="/" className="text-center text-sm font-semibold text-muted underline underline-offset-4">
        손님 화면으로 돌아가기
      </Link>
    </section>
  );
}

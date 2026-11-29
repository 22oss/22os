import Link from "next/link";
import * as cls from "@/ui/classes";

// 손님 화면의 설정 > 정보를 다섯 번 누르면 이 화면이 열린다.
// 계정 로그인은 Supabase를 연결하면 여기에 붙인다. 그때까지는 /admin 주소를 아는 사람은 누구나 들어올 수 있다.
export default function Page() {
  return (
    <section className={`${cls.card} mx-auto flex w-full max-w-md flex-col gap-4 p-6`}>
      <div className="flex flex-col gap-1">
        <h1 className="text-xl font-bold">관리자 로그인</h1>
        <p className="text-sm text-muted">업체 직원과 플랫폼 운영자가 쓰는 화면입니다.</p>
      </div>
      <p className="rounded-xl bg-canvas p-3 text-sm">
        지금은 예시 데이터로 동작해 로그인 없이 들어갑니다. 계정 로그인은 준비 중입니다.
      </p>
      <Link href="/admin" className={`${cls.primary} inline-flex items-center justify-center`}>
        관리자 화면으로 들어가기
      </Link>
      <Link href="/" className="text-center text-sm font-semibold text-muted underline underline-offset-4">
        손님 화면으로 돌아가기
      </Link>
    </section>
  );
}

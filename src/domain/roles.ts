// 권한 체계: 총관리자(플랫폼 전체), 사업주(자기 업체), 일반회원(손님용 앱).
// 지금은 화면이 이 규칙을 따르고, 서버를 붙이면 같은 규칙을 DB의 접근 규칙으로 강제한다.

export type Role = "super" | "owner" | "member";

export const ROLE_LABEL: Record<Role, string> = { super: "총관리자", owner: "사업주", member: "일반회원" };

/** 로그인한 사람. 사업주는 businessIds에 있는 자기 업체만 관리한다. */
export type Session = {
  role: Role;
  name: string;
  businessIds: string[];
  /** 로그인한 계정에 DB가 준 권한이면 true. 없으면 비밀번호 없이 고른 예시 로그인이다. */
  account?: true;
};

/** DB의 user_roles 한 줄을 화면이 쓰는 권한으로 바꾼다. 알 수 없는 값이면 권한이 없는 것으로 본다. */
export function sessionOf(row: { role?: unknown; business_ids?: unknown } | null, name: string): Session | null {
  if (row?.role !== "super" && row?.role !== "owner") return null;
  const ids = Array.isArray(row.business_ids) ? row.business_ids.filter((x): x is string => typeof x === "string") : [];
  return { role: row.role, name, businessIds: row.role === "super" ? [] : ids, account: true };
}

/** 총관리자가 명단에서 보는 가입 계정 한 줄 */
export type Member = { id: string; name: string; email: string; joinedAt: number; role: Role; businessIds: string[] };

/** DB의 list_accounts가 준 줄들을 명단으로 바꾼다. 모양이 맞지 않는 줄은 버리고, 알 수 없는 권한은 손님으로 본다. */
export function toMembers(rows: unknown): Member[] {
  if (!Array.isArray(rows)) return [];
  return rows.flatMap((row: Record<string, unknown> | null): Member[] => {
    if (typeof row?.id !== "string") return [];
    const role: Role = row.role === "super" || row.role === "owner" ? row.role : "member";
    const ids = Array.isArray(row.business_ids) ? row.business_ids.filter((x): x is string => typeof x === "string") : [];
    return [
      {
        id: row.id,
        name: typeof row.name === "string" && row.name.trim() ? row.name.trim() : "이름 없음",
        email: typeof row.email === "string" ? row.email : "",
        joinedAt: typeof row.joined_at === "string" ? Date.parse(row.joined_at) || 0 : 0,
        role,
        businessIds: role === "owner" ? ids : [],
      },
    ];
  });
}

/** 소셜 로그인으로 들어온 손님 계정 */
export type Account = { id: string; name: string; /** 로그인한 방법 (google, kakao) */ via?: string };

/** 로그인 방법마다 이름을 주는 칸이 다르다(카카오는 name·nickname, 구글은 full_name·name). 없으면 이메일 앞부분을 쓴다. */
export function accountName(meta: Record<string, unknown>, email?: string): string {
  const found = [meta.name, meta.full_name, meta.nickname, email?.split("@")[0]].find((v) => typeof v === "string" && v.trim());
  return typeof found === "string" ? found.trim() : "손님";
}

/** 관리자 화면에 들어올 수 있는가. 일반회원과 로그인하지 않은 사람은 들어오지 못한다. */
export const canEnterAdmin = (s: Session | null) => s?.role === "super" || s?.role === "owner";

/** 플랫폼 전체를 다루는 일(업체 추가, 모든 업체 보기)은 총관리자만 한다 */
export const canManagePlatform = (s: Session | null) => s?.role === "super";

/** 그 업체의 운영 화면(손님, 자리, 요청, 메뉴, 결산, 예약 막기)을 다룰 수 있는가 */
export const canManage = (s: Session | null, businessId: string) =>
  s?.role === "super" || (s?.role === "owner" && s.businessIds.includes(businessId));

/** 총관리자가 사업주들에게 알리는 공지사항 */
export type Announcement = { id: string; title: string; body: string; createdAt: number };

export function checkAnnouncement(title: string, body: string): string | null {
  if (!title.trim()) return "공지 제목을 입력하세요.";
  if (!body.trim()) return "공지 내용을 입력하세요.";
  return null;
}

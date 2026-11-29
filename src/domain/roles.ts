// 권한 체계: 총관리자(플랫폼 전체), 사업주(자기 업체), 일반회원(손님용 앱).
// 지금은 화면이 이 규칙을 따르고, 서버를 붙이면 같은 규칙을 DB의 접근 규칙으로 강제한다.

export type Role = "super" | "owner" | "member";

export const ROLE_LABEL: Record<Role, string> = { super: "총관리자", owner: "사업주", member: "일반회원" };

/** 로그인한 사람. 사업주는 businessIds에 있는 자기 업체만 관리한다. */
export type Session = { role: Role; name: string; businessIds: string[] };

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

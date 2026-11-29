"use client";

import { canEnterAdmin, canManagePlatform } from "@/domain/roles";
import { BackLink, NoAccess } from "@/ui/admin-gate";
import * as cls from "@/ui/classes";
import { hhmm, monthDay } from "@/ui/format";
import { addAnnouncement, removeAnnouncement, usePlatform } from "@/ui/store";

/** 공지사항: 총관리자가 올리고, 사업주들이 본다 */
export function NoticeBoard() {
  const { announcements, session } = usePlatform();
  if (!canEnterAdmin(session)) return <NoAccess signedIn={session !== null} />;
  const writer = canManagePlatform(session);

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
      <BackLink />
      <section className={`${cls.card} flex flex-col gap-1`}>
        <h1 className="text-lg font-bold">공지사항</h1>
        <p className="text-sm text-muted">{writer ? "여기에 올린 공지는 모든 사업주의 관리자 화면에 보입니다." : "22OS 운영자가 사업주분들께 알리는 내용입니다."}</p>
      </section>

      {writer && (
        <form
          className={`${cls.card} flex flex-col gap-3`}
          onSubmit={(e) => {
            e.preventDefault();
            const form = e.currentTarget;
            const f = new FormData(form);
            if (addAnnouncement(String(f.get("title") ?? ""), String(f.get("body") ?? ""))) form.reset();
          }}
        >
          <h2 className="text-sm font-bold">공지 올리기</h2>
          <label className="flex flex-col gap-1 text-sm">
            <span className="text-muted">제목</span>
            <input name="title" required maxLength={60} className={cls.field} />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            <span className="text-muted">내용</span>
            <textarea name="body" required rows={4} maxLength={1000} className={`${cls.field} py-2.5`} />
          </label>
          <button type="submit" className={`${cls.primary} self-start`}>
            올리기
          </button>
        </form>
      )}

      {announcements.length === 0 ? (
        <p className={`${cls.card} p-8 text-center text-sm text-muted`}>아직 공지가 없습니다.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {announcements.map((a) => (
            <li key={a.id} className={`${cls.card} flex flex-col gap-2`}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="break-words font-bold">{a.title}</h2>
                  <p className="text-xs text-muted tabular-nums">
                    {monthDay(a.createdAt)} {hhmm(a.createdAt)}
                  </p>
                </div>
                {writer && (
                  <button type="button" className={`${cls.danger} shrink-0`} aria-label={`${a.title} 내리기`} onClick={() => removeAnnouncement(a.id)}>
                    내리기
                  </button>
                )}
              </div>
              <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">{a.body}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

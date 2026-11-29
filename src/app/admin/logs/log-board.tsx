"use client";

import { useCallback, useEffect, useState } from "react";
import { canManagePlatform, ROLE_LABEL, type Role, type RoleChange } from "@/domain/roles";
import { BackLink, NeedAccount, NoAccess } from "@/ui/admin-gate";
import * as cls from "@/ui/classes";
import { hhmm, monthDay } from "@/ui/format";
import { Icon } from "@/ui/icons";
import { listRoleChanges, usePlatform } from "@/ui/store";

function RoleBadge({ role }: { role: Role }) {
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${role === "member" ? "bg-canvas text-muted" : "bg-brand-soft text-brand"}`}>{ROLE_LABEL[role]}</span>;
}

/** 권한 변경 이력: 누가 언제 누구의 권한을 무엇에서 무엇으로 바꿨는지 (총관리자) */
export function LogBoard() {
  const { session, entries } = usePlatform();
  // undefined: 읽는 중, null: 읽지 못함
  const [changes, setChanges] = useState<RoleChange[] | null>();
  const real = canManagePlatform(session) && session?.account === true;
  const reload = useCallback(() => void listRoleChanges().then(setChanges), []);
  useEffect(() => {
    if (real) reload();
  }, [real, reload]);

  if (!canManagePlatform(session)) return <NoAccess signedIn={session !== null} />;
  const stores = (ids: string[]) => ids.map((id) => entries?.find((e) => e.business.id === id)?.business.name ?? id).join(", ");

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
      <BackLink href="/admin/members">가맹주·계정 관리로 돌아가기</BackLink>
      <section className={`${cls.card} flex flex-col gap-1`}>
        <h1 className="text-lg font-bold">권한 변경 이력</h1>
        <p className="text-sm text-muted">계정의 권한이 바뀔 때마다 자동으로 남습니다. 최근 것부터 300건까지 보이고, 지우거나 고칠 수 없습니다.</p>
      </section>

      {!real ? (
        <NeedAccount />
      ) : changes === undefined ? (
        <p className={`${cls.card} p-8 text-center text-sm text-muted`}>이력을 불러오는 중입니다.</p>
      ) : changes === null ? (
        <div className={`${cls.card} flex flex-col items-start gap-3`}>
          <p className="text-sm">이력을 불러오지 못했습니다.</p>
          <button type="button" className={cls.plain} onClick={reload}>
            다시 불러오기
          </button>
        </div>
      ) : changes.length === 0 ? (
        <p className={`${cls.card} p-8 text-center text-sm text-muted`}>아직 바뀐 권한이 없습니다.</p>
      ) : (
        <ol className={`${cls.card} flex flex-col divide-y divide-line p-0`}>
          {changes.map((c) => (
            <li key={c.id} className="flex flex-col gap-1.5 p-4">
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                <p className="flex flex-wrap items-center gap-1.5">
                  <RoleBadge role={c.from} />
                  <Icon name="chevron" className="size-4 text-muted" />
                  <span className="sr-only">에서</span>
                  <RoleBadge role={c.to} />
                </p>
                <time className="text-xs text-muted tabular-nums" dateTime={new Date(c.at).toISOString()}>
                  {monthDay(c.at)} {hhmm(c.at)}
                </time>
              </div>
              <p className="break-all">
                <span className="font-semibold">{c.name}</span> <span className="text-sm text-muted">{c.email}</span>
              </p>
              {c.fromIds.length > 0 && <p className="text-sm text-muted">전에 맡은 가게: {stores(c.fromIds)}</p>}
              {c.toIds.length > 0 && <p className="text-sm">맡은 가게: {stores(c.toIds)}</p>}
              <p className="text-xs text-muted">{c.actor ? `바꾼 사람: ${c.actor}` : "화면이 아니라 DB에서 직접 바꿈"}</p>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

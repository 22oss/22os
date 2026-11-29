"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { canManagePlatform, ROLE_LABEL, type Member, type Role } from "@/domain/roles";
import { BackLink, NoAccess } from "@/ui/admin-gate";
import * as cls from "@/ui/classes";
import { monthDay } from "@/ui/format";
import { listMembers, setMemberRole, usePlatform, type Entry } from "@/ui/store";

const FILTERS: { key: Role | "all"; label: string }[] = [
  { key: "all", label: "전체" },
  { key: "owner", label: "사업주" },
  { key: "super", label: "총관리자" },
  { key: "member", label: "일반회원" },
];
const same = (a: string[], b: string[]) => a.length === b.length && a.every((x) => b.includes(x));

function MemberRow({ member, mine, stores, onSaved }: { member: Member; mine: boolean; stores: Entry[]; onSaved: () => void }) {
  const [role, setRole] = useState<Role>(member.role);
  const [ids, setIds] = useState(member.businessIds);
  const [busy, setBusy] = useState(false);
  const changed = role !== member.role || (role === "owner" && !same(ids, member.businessIds));
  const kept = member.businessIds.map((id) => stores.find((e) => e.business.id === id)?.business.name ?? id);

  return (
    <li className={`${cls.card} flex flex-col gap-3`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h2 className="flex flex-wrap items-center gap-2 font-bold">
            <span className="break-all">{member.name}</span>
            {mine && <span className="rounded-md bg-canvas px-1.5 py-0.5 text-xs font-semibold text-muted">나</span>}
          </h2>
          <p className="break-all text-sm text-muted">{member.email}</p>
          <p className="text-xs text-muted">
            {member.joinedAt > 0 && `${monthDay(member.joinedAt)} 가입`}
            {member.role === "owner" && ` · 맡은 가게: ${kept.join(", ") || "없음"}`}
          </p>
        </div>
        <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${member.role === "member" ? "bg-canvas text-muted" : "bg-brand-soft text-brand"}`}>
          {ROLE_LABEL[member.role]}
        </span>
      </div>

      {mine ? (
        <p className="text-sm text-muted">자기 권한은 바꿀 수 없습니다. 다른 총관리자가 바꿔야 합니다.</p>
      ) : (
        <form
          className="flex flex-col gap-3 border-t border-line pt-3"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            if (await setMemberRole(member.id, role, ids)) onSaved();
            setBusy(false);
          }}
        >
          <div className="flex flex-wrap items-end gap-2">
            <label className="flex min-w-40 flex-1 flex-col gap-1 text-sm">
              <span className="text-muted">권한</span>
              <select className={cls.field} value={role} onChange={(e) => setRole(e.target.value as Role)}>
                <option value="member">일반회원 (권한 없음)</option>
                <option value="owner">사업주</option>
                <option value="super">총관리자</option>
              </select>
            </label>
            <button type="submit" className={`${cls.primary} disabled:bg-gray-300`} disabled={!changed || busy || (role === "owner" && ids.length === 0)}>
              {busy ? "바꾸는 중" : "권한 바꾸기"}
            </button>
          </div>
          {role === "owner" && (
            <fieldset className="flex flex-col gap-1">
              <legend className="text-sm text-muted">맡을 가게 (하나 이상)</legend>
              <div className="mt-1 grid gap-x-4 tablet:grid-cols-2">
                {stores.map(({ business }) => (
                  <label key={business.id} className="flex min-h-11 items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      className="size-5 accent-brand"
                      checked={ids.includes(business.id)}
                      onChange={(e) => setIds((before) => (e.target.checked ? [...before, business.id] : before.filter((id) => id !== business.id)))}
                    />
                    <span className="min-w-0 break-words">{business.name}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          )}
        </form>
      )}
    </li>
  );
}

/** 가맹주·계정 관리: 가입한 계정의 명단을 보고 사업주나 총관리자 권한을 주고 뺀다 (총관리자) */
export function MemberBoard() {
  const { session, account, entries } = usePlatform();
  // undefined: 읽는 중, null: 읽지 못함
  const [members, setMembers] = useState<Member[] | null>();
  const [filter, setFilter] = useState<Role | "all">("all");
  const real = canManagePlatform(session) && session?.account === true;
  const reload = useCallback(() => void listMembers().then(setMembers), []);
  useEffect(() => {
    if (real) reload();
  }, [real, reload]);

  if (!canManagePlatform(session)) return <NoAccess signedIn={session !== null} />;
  const shown = members?.filter((m) => filter === "all" || m.role === filter) ?? [];

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
      <BackLink />
      <section className={`${cls.card} flex flex-col gap-1`}>
        <h1 className="text-lg font-bold">가맹주·계정 관리</h1>
        <p className="text-sm text-muted">
          22OS에 로그인한 적이 있는 계정입니다. 가맹주가 먼저 구글로 로그인하면 여기에 나타나고, 그 계정에 사업주 권한과 맡을 가게를 정해 줍니다. 바꾼 권한은 그 사람이 다시 들어올 때부터
          적용됩니다.
        </p>
      </section>

      {!real ? (
        <div className={`${cls.card} flex flex-col items-start gap-3`}>
          <p className="text-sm">계정 명단은 예시 로그인으로는 볼 수 없습니다. 총관리자 권한이 있는 계정으로 로그인해 주세요.</p>
          <Link href="/my" className={`${cls.primary} inline-flex items-center`}>
            로그인하러 가기
          </Link>
        </div>
      ) : members === undefined ? (
        <p className={`${cls.card} p-8 text-center text-sm text-muted`}>명단을 불러오는 중입니다.</p>
      ) : members === null ? (
        <div className={`${cls.card} flex flex-col items-start gap-3`}>
          <p className="text-sm">명단을 불러오지 못했습니다.</p>
          <button type="button" className={cls.plain} onClick={reload}>
            다시 불러오기
          </button>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap gap-2" role="group" aria-label="권한으로 거르기">
            {FILTERS.map((f) => (
              <button
                key={f.key}
                type="button"
                aria-pressed={filter === f.key}
                className={`min-h-11 rounded-full border px-4 text-sm font-semibold ${filter === f.key ? "border-brand bg-brand text-white" : "border-line bg-surface hover:bg-canvas"}`}
                onClick={() => setFilter(f.key)}
              >
                {f.label} <span className="tabular-nums">{f.key === "all" ? members.length : members.filter((m) => m.role === f.key).length}</span>
              </button>
            ))}
          </div>
          {shown.length === 0 ? (
            <p className={`${cls.card} p-8 text-center text-sm text-muted`}>
              {filter === "owner" ? "아직 사업주 권한을 준 계정이 없습니다. 전체 목록에서 계정을 골라 사업주로 바꿔 주세요." : "해당하는 계정이 없습니다."}
            </p>
          ) : (
            <ul className="flex flex-col gap-3">
              {shown.map((m) => (
                <MemberRow key={m.id} member={m} mine={m.id === account?.id} stores={entries ?? []} onSaved={reload} />
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}

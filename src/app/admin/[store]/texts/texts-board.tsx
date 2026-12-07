"use client";

import { useState } from "react";
import * as cls from "@/ui/classes";
import { canManage } from "@/domain/roles";
import { saveTexts, useOps, usePlatform } from "@/ui/store";

const label = "flex flex-col gap-1 text-sm";

/** 사업주가 손님 예약 화면의 단계 이름, 일정 안내문, 예약 전 약속을 정한다. 비워 둔 칸은 업종의 기본 문구가 나온다. */
export function TextsBoard() {
  const { business, labels } = useOps();
  const { session } = usePlatform();
  const [saving, setSaving] = useState(false);
  if (!business) return null;
  // 계정으로 로그인한 사업주·총관리자면 DB에 저장된다. 예시 로그인은 이 브라우저에서만 바뀐다.
  const saves = session?.account === true && canManage(session, business.id);
  const agree = business.agree ?? [];

  return (
    <form
      key={business.id}
      className={`${cls.card} flex flex-col gap-5 break-keep`}
      onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const text = (k: string) => String(f.get(k) ?? "");
        setSaving(true);
        await saveTexts(business.id, { slot: text("slot"), menu: text("menu"), notice: text("notice"), agree: f.getAll("agree").map(String) });
        setSaving(false);
      }}
    >
      <div>
        <h2 className="text-lg font-bold">예약 안내</h2>
        <p className="text-sm text-muted">손님이 이 가게를 예약할 때 보는 단계 이름과 안내문, 예약 전에 꼭 지킬 약속을 정합니다. 비워 둔 칸은 업종의 기본 문구가 나옵니다.</p>
        <p className="text-sm text-muted">
          {saves ? "저장하면 손님 예약 화면에 바로 나옵니다." : "예시 로그인이라 저장한 것은 이 브라우저에만 남고 새로 고치면 사라집니다."}
        </p>
      </div>

      <fieldset className="grid gap-3 tablet:grid-cols-2">
        <legend className="mb-2 font-semibold">단계 이름</legend>
        <label className={label}>
          <span className="text-muted">자리 고르는 단계 (기본: {labels.slot})</span>
          <input name="slot" maxLength={20} defaultValue={business.labels?.slot} placeholder={labels.slot} className={cls.field} />
        </label>
        <label className={label}>
          <span className="text-muted">미리 고르는 단계 (기본: {labels.menu})</span>
          <input name="menu" maxLength={20} defaultValue={business.labels?.menu} placeholder={labels.menu} className={cls.field} />
        </label>
      </fieldset>

      <label className={label}>
        <span className="font-semibold">일정 단계 아래 안내문</span>
        <span className="text-muted">예약할 시간을 고르는 곳 아래에 나옵니다. 비워 두면 &ldquo;줄이 그어진 시간은 마감됐습니다&rdquo;처럼 기본 안내가 나옵니다.</span>
        <textarea name="notice" maxLength={200} rows={3} defaultValue={business.notice} className={`${cls.field} py-2`} />
      </label>

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-2 font-semibold">예약 전 약속 (3개까지)</legend>
        <p className="text-sm text-muted">적어 둔 약속은 손님이 모두 체크해야 예약할 수 있습니다. 비워 둔 줄은 빠집니다.</p>
        {[0, 1, 2].map((i) => (
          <label key={i} className={label}>
            <span className="text-muted">약속 {i + 1}</span>
            <input name="agree" maxLength={80} defaultValue={agree[i]} className={cls.field} />
          </label>
        ))}
      </fieldset>

      <button type="submit" className={`${cls.primary} self-start disabled:opacity-60`} disabled={saving}>
        {saving ? "저장하는 중" : "저장하기"}
      </button>
    </form>
  );
}

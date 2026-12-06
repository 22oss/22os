"use client";

import { useState } from "react";
import { backupText } from "@/domain/backup";
import * as cls from "./classes";
import { useOnline } from "./online";
import { say, useOps } from "./store";

/** 지금 상황을 글로 만들어 복사한다. 복사가 막힌 브라우저에서도 옮겨 적을 수 있게 만든 글을 아래에 펼쳐 둔다. */
function BackupButton() {
  const { ops, business, labels } = useOps();
  const [text, setText] = useState<string | null>(null);
  if (!ops || !business) return null;

  const copy = async () => {
    const made = backupText(business.name, labels, ops, Date.now());
    setText(made);
    try {
      await navigator.clipboard.writeText(made);
      say("지금 상황을 복사했습니다. 메모나 메시지에 붙여 두세요.");
    } catch {
      say("복사하지 못했습니다. 아래 글을 길게 눌러 직접 복사하세요.", true);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <button type="button" className={`${cls.primary} self-start`} onClick={copy}>
        {text ? "지금 상황 다시 복사하기" : "지금 상황 복사하기"}
      </button>
      {text && (
        <textarea
          readOnly
          aria-label="복사한 내용"
          value={text}
          rows={Math.min(14, text.split("\n").length)}
          className={`${cls.field} py-2 font-mono text-xs leading-relaxed`}
          onFocus={(e) => e.currentTarget.select()}
        />
      )}
    </div>
  );
}

/** 사장님 요약에 늘 두는 비상 수기 백업 (PRD 8장 화면 6) */
export function BackupCard() {
  const { labels } = useOps();
  return (
    <section aria-labelledby="sum-backup" className={`${cls.card} flex flex-col gap-3`}>
      <div>
        <h2 id="sum-backup" className="text-lg font-bold">
          비상 수기 백업
        </h2>
        <p className="text-sm text-muted">
          인터넷이나 기기가 멈추면 종이에 적어 운영합니다. 오늘 방문, {labels.slot} 상태, 끝나지 않은 {labels.request}을 글로 복사해 두면 복구한 뒤 화면과 맞춰 볼 수 있습니다.
        </p>
      </div>
      <BackupButton />
    </section>
  );
}

/** 업체 화면에서 연결이 끊기면 어느 탭에 있든 바로 백업할 수 있게 띄운다 */
export function OfflineBackup() {
  const online = useOnline();
  if (online) return null;
  return (
    <section aria-labelledby="offline-backup" className={`${cls.card} flex flex-col gap-3 border-red-200 bg-red-50`}>
      <div>
        <h2 id="offline-backup" className="font-bold text-red-700">
          연결이 돌아올 때까지 종이에 적어 운영하세요
        </h2>
        <p className="text-sm text-red-700">지금 상황을 복사해 두면 복구한 뒤 화면과 맞춰 볼 수 있습니다. 끊긴 동안 바꾼 내용은 저장되지 않습니다.</p>
      </div>
      <BackupButton />
    </section>
  );
}

"use client";

// 사이트를 일반 상세 모드로 볼지 큰글씨 간편 모드로 볼지. 이 기기의 브라우저에만 저장한다.
// 큰글씨는 화면 전체를 키우지 않는다. 업체 관리 화면만 항목 수를 줄인 큰글씨 화면(SeniorView)으로 바뀐다.
import { useSyncExternalStore } from "react";
import { MODE_KEY as KEY, OLD_MODE_KEY as OLD_KEY } from "./mode-script.ts";

export type AdminMode = "normal" | "senior";
// 사용설명서대로 isSeniorMode에 "true"/"false"로 둔다
const listeners = new Set<() => void>();
// 저장소를 쓸 수 없는 브라우저(사생활 보호 모드 등)에서도 이번 방문 동안은 고른 화면을 지킨다
let memory: AdminMode | "unset" | null = null;

/** 저장된 값을 모드로. 지금 키는 "true"/"false", 예전 키는 "senior"/"normal", 그 밖은 아직 안 고름 */
export function parseMode(saved: string | null): AdminMode | "unset" {
  if (saved === "true" || saved === "senior") return "senior";
  if (saved === "false" || saved === "normal") return "normal";
  return "unset";
}

function read(): AdminMode | "unset" {
  if (memory) return memory;
  try {
    return parseMode(localStorage.getItem(KEY) ?? localStorage.getItem(OLD_KEY));
  } catch {
    return "unset";
  }
}

/** "unset"이면 고른 값을 지워 첫 화면 분기를 다시 띄운다 */
export function setAdminMode(mode: AdminMode | "unset") {
  memory = mode;
  try {
    localStorage.removeItem(OLD_KEY);
    if (mode === "unset") localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, String(mode === "senior"));
  } catch {
    // 저장하지 못해도 지금 화면은 바꾼다
  }
  // 첫 화면 분기를 보이고 숨기는 것과 큰글씨는 CSS가 이 값으로 정한다 (mode-script.ts)
  document.documentElement.dataset.mode = mode;
  listeners.forEach((l) => l());
}

/** 고른 화면. 처음이면 "unset", 서버에서는 null. */
export function useAdminMode(): AdminMode | "unset" | null {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    read,
    () => null,
  );
}

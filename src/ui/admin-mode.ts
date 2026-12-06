"use client";

// 업체 관리 화면을 일반 상세 모드로 볼지 큰글씨 간편 모드로 볼지. 이 기기의 브라우저에만 저장한다.
import { useSyncExternalStore } from "react";

export type AdminMode = "normal" | "senior";
const KEY = "22os-admin-mode";
const listeners = new Set<() => void>();
// 저장소를 쓸 수 없는 브라우저(사생활 보호 모드 등)에서도 이번 방문 동안은 고른 화면을 지킨다
let memory: AdminMode | null = null;

/** 아직 고르지 않았으면 "unset" */
function read(): AdminMode | "unset" {
  if (memory) return memory;
  try {
    const saved = localStorage.getItem(KEY);
    return saved === "normal" || saved === "senior" ? saved : "unset";
  } catch {
    return "unset";
  }
}

export function setAdminMode(mode: AdminMode) {
  memory = mode;
  try {
    localStorage.setItem(KEY, mode);
  } catch {
    // 저장하지 못해도 지금 화면은 바꾼다
  }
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

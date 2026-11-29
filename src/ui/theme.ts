"use client";

// 화면 설정: 밝게(기본), 어둡게, 기기 설정 따름. 이 기기의 브라우저에만 저장한다.
import { useSyncExternalStore } from "react";
import { THEME_KEY } from "./theme-script";

export type Theme = "light" | "dark" | "system";
export const THEMES: Record<Theme, string> = { light: "밝게", dark: "어둡게", system: "기기 설정 따름" };

const listeners = new Set<() => void>();
const dark = () => window.matchMedia("(prefers-color-scheme: dark)");

function read(): Theme {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    return saved === "dark" || saved === "system" ? saved : "light";
  } catch {
    // 저장소를 쓸 수 없는 브라우저(사생활 보호 모드 등)에서는 밝은 화면으로 둔다
    return "light";
  }
}

function apply(theme: Theme) {
  document.documentElement.dataset.theme = theme === "dark" || (theme === "system" && dark().matches) ? "dark" : "light";
}

export function setTheme(theme: Theme) {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // 저장하지 못해도 지금 화면에는 적용한다
  }
  apply(theme);
  listeners.forEach((l) => l());
}

/** 지금 고른 화면 설정. 서버에서는 null. */
export function useTheme(): Theme | null {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      // "기기 설정 따름"일 때 기기가 밝기를 바꾸면 따라간다
      const follow = () => apply(read());
      dark().addEventListener("change", follow);
      return () => {
        listeners.delete(l);
        dark().removeEventListener("change", follow);
      };
    },
    read,
    () => null,
  );
}

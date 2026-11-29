"use client";

// 홈 화면에 바로가기 추가. 브라우저가 설치 창을 내줄 수 있을 때만 버튼으로 바로 띄울 수 있다
// (Android Chrome, PC Chrome·Edge). iPhone·iPad에는 그런 방법이 없어 순서를 안내한다.
import { useSyncExternalStore } from "react";

type PromptEvent = Event & { prompt: () => Promise<unknown> };

let prompt: PromptEvent | null = null;
const listeners = new Set<() => void>();
const tell = () => listeners.forEach((l) => l());

// 브라우저는 이 신호를 페이지를 연 직후에 한 번만 준다. 설정 화면을 열기 전에 받아 둬야 해서 손님 화면의 틀(AppNav)이 이 파일을 불러온다.
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    prompt = e as PromptEvent;
    tell();
  });
  window.addEventListener("appinstalled", () => {
    prompt = null;
    tell();
  });
}

export type InstallState = "installed" | "ready" | "ios" | "manual";

function read(): InstallState {
  const nav = navigator as Navigator & { standalone?: boolean };
  if (nav.standalone || window.matchMedia("(display-mode: standalone)").matches) return "installed";
  if (prompt) return "ready";
  // iPadOS는 자신을 Mac이라고 알린다. 터치가 되는 Mac은 iPad다.
  if (/iPhone|iPad|iPod/.test(nav.userAgent) || (/Macintosh/.test(nav.userAgent) && nav.maxTouchPoints > 1)) return "ios";
  return "manual";
}

/** installed: 이미 홈 화면에서 연 것. ready: 설치 창을 띄울 수 있음. ios, manual: 직접 추가하는 순서를 안내해야 함. 서버에서는 null. */
export function useInstall(): InstallState | null {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    read,
    () => null,
  );
}

/** 설치 창을 띄운다. 띄울 수 없으면 false. */
export function askInstall(): boolean {
  if (!prompt) return false;
  void prompt.prompt();
  // 한 번 쓴 신호는 다시 쓸 수 없다
  prompt = null;
  tell();
  return true;
}

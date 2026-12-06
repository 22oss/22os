"use client";

import { useSyncExternalStore } from "react";

function subscribe(changed: () => void) {
  window.addEventListener("online", changed);
  window.addEventListener("offline", changed);
  return () => {
    window.removeEventListener("online", changed);
    window.removeEventListener("offline", changed);
  };
}

/** 브라우저가 인터넷에 연결돼 있는가. 서버에서 그리는 첫 화면은 연결된 것으로 본다. */
export const useOnline = () => useSyncExternalStore(subscribe, () => navigator.onLine, () => true);

// 화면 설정을 저장하는 이름과, 페이지를 그리기 전에 그 설정을 적용하는 스크립트. 서버(layout)와 브라우저(theme.ts)가 함께 쓴다.
export const THEME_KEY = "22os-theme";

/** <html data-theme>을 정한다. 저장된 값이 dark이거나, system이고 기기가 어두운 화면이면 dark, 그 밖에는 light. */
export const THEME_SCRIPT = `try{var t=localStorage.getItem("${THEME_KEY}");document.documentElement.dataset.theme=t==="dark"||(t==="system"&&matchMedia("(prefers-color-scheme: dark)").matches)?"dark":"light"}catch(e){}`;

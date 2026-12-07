// 일반 상세 모드와 큰글씨 간편 모드를 저장하는 이름과, 페이지를 그리기 전에 그 값을 <html data-mode>에 적는 스크립트.
// 서버(layout)와 브라우저(admin-mode.ts)가 함께 쓴다. 첫 화면 분기를 보일지와 큰글씨는 globals.css가 data-mode로 정한다.
export const MODE_KEY = "isSeniorMode";
// 예전 키에 고른 값도 읽어서 다시 묻지 않는다
export const OLD_MODE_KEY = "22os-admin-mode";

/** false로 바꾸면 첫 화면 분기를 건너뛰고 일반 상세 모드로 연다. [모드 바꾸기]는 다른 모드로 바로 바꾼다. */
export const WELCOME_ON: boolean = true;

const UNSET = WELCOME_ON ? "unset" : "normal";

/** <html data-mode>를 senior, normal, (아직 안 고른 기기는) unset으로 정한다. 읽는 규칙은 admin-mode.ts의 parseMode와 같다. */
export const MODE_SCRIPT = `try{var m=localStorage.getItem("${MODE_KEY}");if(m===null)m=localStorage.getItem("${OLD_MODE_KEY}");document.documentElement.dataset.mode=m==="true"||m==="senior"?"senior":m==="false"||m==="normal"?"normal":"${UNSET}"}catch(e){document.documentElement.dataset.mode="${UNSET}"}`;

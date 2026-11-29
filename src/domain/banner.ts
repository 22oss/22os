// 첫 화면 맨 위의 배너. 총관리자가 등록하고, 고치고, 순서를 바꾸고, 숨기고, 지운다.

/** 배너를 눌렀을 때 일어나는 일 */
export type BannerAction =
  | { type: "none" }
  /** 연결 페이지로 간다 */
  | { type: "link"; href: string }
  /** 안내 창을 연다. button이 있으면 창 아래에 그 주소로 가는 버튼을 둔다. */
  | { type: "detail"; title: string; body: string; button?: { label: string; href: string } };

export type TopBanner = {
  id: string;
  /** 관리 화면에서 배너를 구분하는 이름. 손님에게는 보이지 않는다. */
  name: string;
  /** 이미지 주소. 앱 안의 경로(/images/…)나 https 주소 */
  src: string;
  /** 이미지 설명. 이미지 안의 글을 보지 못하는 손님에게 화면 낭독기가 읽어 준다. */
  alt: string;
  /** 이미지 둘레에 남는 자리를 채우는 색 (#rrggbb) */
  bg: string;
  /** contain은 이미지가 다 보이게, cover는 칸을 꽉 채우고 넘치는 부분을 자른다 */
  fit: "contain" | "cover";
  /** 이미지 출처. 배너 아래에 적는다. */
  credit?: string;
  /** 숨긴 배너는 손님 화면에 나오지 않는다 */
  hidden?: boolean;
  action: BannerAction;
};

export type BannerDraft = Omit<TopBanner, "id">;

/** 새 배너를 만들 때 채워 두는 값 */
export const EMPTY_BANNER: BannerDraft = { name: "", src: "", alt: "", bg: "#ffffff", fit: "contain", action: { type: "none" } };

const isPath = (v: string) => v.startsWith("/") && !v.startsWith("//") && !/\s/.test(v);
const isAddress = (v: string) => isPath(v) || (v.startsWith("https://") && URL.canParse(v));

/** 배너를 눌렀을 때 갈 주소로 쓸 수 있는가. 앱 안의 경로(/로 시작)나 https 주소여야 한다. */
export function checkLink(link: string): string | null {
  return isAddress(link.trim()) ? null : "주소는 /로 시작하는 앱 안의 경로나 https:// 로 시작하는 주소로 적어 주세요.";
}

/** 저장해도 되는 배너인가. 안 되면 총관리자에게 보여 줄 이유를 돌려준다. */
export function checkBanner(b: BannerDraft): string | null {
  if (!b.name.trim()) return "배너 이름을 입력하세요.";
  if (!isAddress(b.src.trim())) return "이미지 주소는 /images/… 같은 앱 안의 경로나 https:// 로 시작하는 주소로 적어 주세요.";
  if (!b.alt.trim()) return "이미지 설명을 입력하세요. 이미지 안의 글을 보지 못하는 손님에게 읽어 주는 글입니다.";
  if (!/^#[0-9a-fA-F]{6}$/.test(b.bg)) return "바탕색을 골라 주세요.";
  if (b.action.type === "link") return checkLink(b.action.href);
  if (b.action.type === "detail") {
    if (!b.action.title.trim()) return "안내 창의 제목을 입력하세요.";
    if (!b.action.body.trim()) return "안내 창의 내용을 입력하세요.";
    const button = b.action.button;
    if (button && !button.label.trim()) return "안내 창 버튼의 글자를 입력하세요.";
    if (button) return checkLink(button.href);
  }
  return null;
}

/** 앞뒤 공백을 걷어 내고, 비어 있는 선택 항목은 없앤다 */
function tidy(b: BannerDraft): BannerDraft {
  const a = b.action;
  const action: BannerAction =
    a.type === "link"
      ? { type: "link", href: a.href.trim() }
      : a.type === "detail"
        ? { type: "detail", title: a.title.trim(), body: a.body.trim(), button: a.button ? { label: a.button.label.trim(), href: a.button.href.trim() } : undefined }
        : { type: "none" };
  return { name: b.name.trim(), src: b.src.trim(), alt: b.alt.trim(), bg: b.bg.toLowerCase(), fit: b.fit, credit: b.credit?.trim() || undefined, hidden: b.hidden || undefined, action };
}

/** id가 있으면 그 배너를 고치고, 없으면 newId로 맨 뒤에 더한다. 저장할 수 없으면 이유를 돌려준다. */
export function saveBanner(list: TopBanner[], id: string | null, draft: BannerDraft, newId: string): TopBanner[] | string {
  const error = checkBanner(draft);
  if (error) return error;
  if (id === null) return [...list, { id: newId, ...tidy(draft) }];
  if (!list.some((b) => b.id === id)) return "배너를 찾을 수 없습니다.";
  return list.map((b) => (b.id === id ? { id, ...tidy(draft) } : b));
}

export const removeBanner = (list: TopBanner[], id: string) => list.filter((b) => b.id !== id);

/** 배너를 한 칸 앞(-1)이나 뒤(1)로 옮긴다. 끝에서는 그대로 둔다. */
export function moveBanner(list: TopBanner[], id: string, by: -1 | 1): TopBanner[] {
  const from = list.findIndex((b) => b.id === id);
  const to = from + by;
  if (from < 0 || to < 0 || to >= list.length) return list;
  const next = [...list];
  [next[from], next[to]] = [next[to], next[from]];
  return next;
}

export const toggleBanner = (list: TopBanner[], id: string) => list.map((b) => (b.id === id ? { ...b, hidden: b.hidden ? undefined : true } : b));

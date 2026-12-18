"use client";

// 화면이 구독하는 플랫폼 상태: 업체 목록과 업체별 운영 데이터.
// 가게 정보(가게, 자리, 메뉴, 리뷰, 배너)는 Supabase에서 읽는다. 메뉴(계정으로 로그인한 사업주·총관리자가 바꾼 것)와
// 리뷰(로그인한 손님이 쓴 것)는 DB에 저장한다. 그 밖의 것(자리 상태, 방문, 요청)과 화면에서 바꾼 나머지는
// 아직 브라우저 메모리에만 있어서 새로고침하면 사라진다.
import { createContext, useCallback, useContext, useSyncExternalStore } from "react";
import { BANNER_QUERY, BUSINESS_QUERY, cleanTexts, toBanners, toEntries, toReview, toTexts, type ReviewRow } from "@/domain/catalog";
import * as bannerRules from "@/domain/banner";
import type { BannerDraft, TopBanner } from "@/domain/banner";
import * as rules from "@/domain/business";
import { canDo, checkMenuItem, checkReview, DEFAULT_CATEGORIES, KINDS, type Banner, type Business, type BusinessKind, type Category, type Labels, type MenuItem, type Review } from "@/domain/business";
import { accountName, canManage, checkAnnouncement, sessionOf, toMembers, toRoleChanges, type Account, type Announcement, type Member, type Role, type RoleChange, type Session } from "@/domain/roles";
import { applyCommand, openSlotIds, openSlots, type Command, type Ops, type OrderLine } from "@/domain/ops";
import { checkPhotoFile, checkPhotoPick, PHOTO, photoPath } from "@/domain/photo";
import { emptyOps, sampleAnnouncements, sampleBanners, samplePlatform, sampleTopBanners } from "@/domain/sample";
import { josa } from "./format";
import { shrinkPhoto } from "./photo";

export type Entry = { business: Business; ops: Ops; reviews: Review[] };
/** change: 무언가를 바꾼 결과 알림. 연결이 끊긴 동안에는 저장되지 않았다는 말을 덧붙인다. */
type Notice = { text: string; bad: boolean; change: boolean };
type Snapshot = {
  entries: Entry[] | null;
  now: number;
  notice: Notice | null;
  banners: Banner[];
  /** 총관리자가 사업주들에게 알리는 공지. 최근 것이 앞에 온다. */
  announcements: Announcement[];
  /** 첫 화면 맨 위의 배너. 총관리자가 배너 관리에서 바꾼다. 숨긴 것도 들어 있다. */
  topBanners: TopBanner[];
  /** 손님이 가게를 찾을 때 고르는 카테고리. 총관리자가 바꾼다. */
  categories: Category[];
  /** 이 손님이 저장한 업체 ID. 로그인이 생기면 계정에 묶는다. */
  saved: string[];
  /** 이 손님이 넣은 예약. 내용은 그 업체의 방문(visit)에 있다. */
  bookings: { businessId: string; visitId: string }[];
  /** 관리자 화면에 로그인한 사람. 지금은 예시 계정이고, 계정 로그인이 붙으면 실제 계정으로 바뀐다. */
  session: Session | null;
  /** 소셜 로그인으로 들어온 손님. 아직 예약과 저장한 곳을 계정에 묶지는 않는다. */
  account: Account | null;
  /** 지금 쓸 수 있는 로그인 방법. Supabase 대시보드에서 켜 둔 것만 들어온다. */
  logins: Login[];
};

export const LOGINS = { kakao: "카카오", google: "구글" } as const;
export type Login = keyof typeof LOGINS;

const EMPTY: Snapshot = { entries: null, now: 0, notice: null, banners: [], announcements: [], topBanners: sampleTopBanners, categories: DEFAULT_CATEGORIES, saved: [], bookings: [], session: null, account: null, logins: [] };
let snapshot = EMPTY;
const listeners = new Set<() => void>();
let clock: ReturnType<typeof setInterval> | undefined;
let noticeTimer: ReturnType<typeof setTimeout> | undefined;

function set(next: Partial<Snapshot>) {
  snapshot = { ...snapshot, ...next };
  listeners.forEach((l) => l());
}

// 둘 다 브라우저에 그대로 내려가는 공개용 값이다. 쓰기는 DB의 접근 규칙이 막는다.
const API = process.env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
/** DB를 쓰는 빌드인가. 아니면 예시 데이터로만 동작한다. */
export const HAS_DB = Boolean(API && KEY);
let loading = false;

async function load(api: string, apikey: string) {
  const get = async (query: string) => {
    const res = await fetch(`${api}/rest/v1/${query}`, { headers: { apikey } });
    if (!res.ok) throw new Error(`${res.status}`);
    return res.json();
  };
  try {
    const [rows, banners] = await Promise.all([get(BUSINESS_QUERY), get(BANNER_QUERY)]);
    const now = Date.now();
    set({ entries: toEntries(rows, samplePlatform(now)), now, banners: toBanners(banners), announcements: sampleAnnouncements(now) });
  } catch {
    set({ entries: [], now: Date.now(), notice: notify("가게 정보를 불러오지 못했습니다. 잠시 뒤에 새로고침해 주세요.", true) });
  }
}

// 로그인은 Supabase Auth가 맡는다. 라이브러리가 커서 첫 화면을 그린 뒤에 따로 불러온다.
let supabase: import("@supabase/supabase-js").SupabaseClient | null = null;

/** 로그인한 계정에 DB가 준 권한(총관리자, 사업주)을 읽어 관리자 화면의 로그인으로 삼는다. 권한이 없으면 손님이다. */
async function loadRole(account: Account | null) {
  const fromAccount = snapshot.session?.account === true;
  if (!account || !supabase) {
    // 계정에서 온 권한은 로그아웃하면 함께 사라진다. 예시 로그인은 건드리지 않는다.
    if (fromAccount) set({ session: null });
    return;
  }
  // 접근 규칙이 자기 줄만 보여 주므로 조건 없이 읽는다
  const { data } = await supabase.from("user_roles").select("role, business_ids").maybeSingle();
  const session = sessionOf(data, account.name);
  if (session) set({ session });
  else if (fromAccount) set({ session: null });
}

async function watchAccount(api: string, apikey: string) {
  try {
    const { createClient } = await import("@supabase/supabase-js");
    supabase = createClient(api, apikey);
    // 로그인하고 돌아왔을 때, 다시 열었을 때, 로그아웃했을 때 모두 여기로 온다
    supabase.auth.onAuthStateChange((_event, s) => {
      const account: Account | null = s ? { id: s.user.id, name: accountName(s.user.user_metadata, s.user.email), via: s.user.app_metadata.provider } : null;
      set({ account });
      // 이 콜백 안에서 DB를 바로 읽으면 라이브러리가 서로 기다리다 멈출 수 있어, 콜백이 끝난 뒤에 읽는다
      setTimeout(() => void loadRole(account), 0);
    });
    const res = await fetch(`${api}/auth/v1/settings`, { headers: { apikey } });
    const on: Record<string, unknown> = res.ok ? ((await res.json()).external ?? {}) : {};
    set({ logins: (Object.keys(LOGINS) as Login[]).filter((k) => on[k] === true) });
  } catch {
    // 로그인을 쓸 수 없어도 나머지는 그대로 동작한다
  }
}

/** 서버에 로그인한 계정을 알리는 머리글. 계정으로 로그인하지 않았으면(예시 로그인 포함) 비어 있다. */
export async function accountHeaders(): Promise<Record<string, string>> {
  const token = (await supabase?.auth.getSession())?.data.session?.access_token;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

/** 손님이 소셜 로그인을 시작한다. 로그인 화면으로 넘어갔다가 마이 탭으로 돌아온다. */
export async function logIn(how: Login) {
  const result = await supabase?.auth.signInWithOAuth({ provider: how, options: { redirectTo: `${window.location.origin}/my` } });
  if (!result || result.error) set({ notice: notify("로그인을 시작하지 못했습니다. 잠시 뒤에 다시 시도해 주세요.", true) });
}

export async function logOut() {
  const result = await supabase?.auth.signOut();
  set({ notice: result && !result.error ? notify("로그아웃했습니다.", false) : notify("로그아웃하지 못했습니다. 다시 시도해 주세요.", true) });
}

/** 가입한 계정의 명단 (총관리자). 부르는 사람이 총관리자인지는 DB가 확인한다. 읽지 못하면 null이다. */
export async function listMembers(): Promise<Member[] | null> {
  const result = await supabase?.rpc("list_accounts");
  return result && !result.error ? toMembers(result.data) : null;
}

/** 권한을 바꾼 이력, 최근 것부터 (총관리자). 읽지 못하면 null이다. */
export async function listRoleChanges(): Promise<RoleChange[] | null> {
  const result = await supabase?.rpc("list_role_changes");
  return result && !result.error ? toRoleChanges(result.data) : null;
}

/** 계정의 권한을 바꾼다 (총관리자). 사업주는 맡을 가게가 있어야 하고, 자기 권한은 바꾸지 못한다. 규칙은 DB가 지킨다. */
export async function setMemberRole(id: string, role: Role, businessIds: string[]): Promise<boolean> {
  const result = await supabase?.rpc("set_account_role", { target: id, new_role: role, new_business_ids: role === "owner" ? businessIds : [] });
  const ok = !!result && !result.error;
  // DB가 돌려주는 거절 이유는 사람이 읽는 문장이다
  set({ notice: ok ? notify("권한을 바꿨습니다.", false) : notify(result?.error?.message || "권한을 바꾸지 못했습니다. 다시 시도해 주세요.", true) });
  return ok;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // 첫 구독은 브라우저에서만 일어난다
  if (!snapshot.entries && !loading) {
    if (API && KEY) {
      loading = true;
      void load(API, KEY);
      void watchAccount(API, KEY);
    } else {
      // 환경 변수를 넣지 않은 빌드는 예시 데이터로 동작한다
      const now = Date.now();
      snapshot = { ...EMPTY, entries: samplePlatform(now), now, banners: sampleBanners, announcements: sampleAnnouncements(now) };
    }
  }
  // 경과 시간 표시를 위해 30초마다 현재 시각을 갱신한다
  clock ??= setInterval(() => set({ now: Date.now() }), 30_000);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      clearInterval(clock);
      clock = undefined;
    }
  };
}

/** 화면 아래에 잠깐 뜨는 알림을 띄운다. 복사처럼 아무것도 바꾸지 않은 일을 알릴 때 쓴다. */
export function say(text: string, bad = false) {
  set({ notice: notify(text, bad, false) });
}

function notify(text: string, bad: boolean, change = true): Notice {
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => set({ notice: null }), 3200);
  return { text, bad, change };
}

/** 플랫폼 전체: 업체 목록 */
export function usePlatform(): Snapshot {
  return useSyncExternalStore(subscribe, () => snapshot, () => EMPTY);
}

export function addBusiness(name: string, kind: BusinessKind, area = "", intro = ""): string | null {
  if (!snapshot.entries) return null;
  if (!name.trim()) {
    set({ notice: notify("업체 이름을 입력하세요.", true) });
    return null;
  }
  const id = `b-${crypto.randomUUID().slice(0, 8)}`;
  const business: Business = { id, name: name.trim(), kind, area: area.trim(), intro: intro.trim(), tags: [], hours: { open: 11, close: 21 }, menu: [] };
  set({
    entries: [...snapshot.entries, { business, ops: emptyOps(), reviews: [] }],
    notice: notify(`${josa(business.name, "을/를")} 추가했습니다. 먼저 ${josa(KINDS[kind].labels.slot, "을/를")} 등록하세요.`, false),
  });
  return id;
}

// 카테고리 관리 (총관리자). 규칙이 거절하면 그 이유를 알림으로 보여 준다.
function changeCategories(result: Category[] | string, done: string): boolean {
  if (typeof result === "string") {
    set({ notice: notify(result, true) });
    return false;
  }
  set({ categories: result, notice: notify(done, false) });
  return true;
}
export const addCategory = (name: string) => changeCategories(rules.addCategory(snapshot.categories, `c-${crypto.randomUUID().slice(0, 8)}`, name), `${name.trim()} 카테고리를 만들었습니다.`);
export const renameCategory = (id: string, name: string) => changeCategories(rules.renameCategory(snapshot.categories, id, name), "카테고리 이름을 바꿨습니다.");
export const removeCategory = (id: string) => changeCategories(rules.removeCategory(snapshot.categories, id), "카테고리를 지웠습니다.");
export const addKind = (categoryId: string, name: string, base: BusinessKind) =>
  changeCategories(rules.addKind(snapshot.categories, `k-${crypto.randomUUID().slice(0, 8)}`, name, base, categoryId), `${name.trim()} 업종을 더했습니다.`);

/** 총관리자가 공지를 올린다. 사업주들의 관리자 화면에 보인다. */
export function addAnnouncement(title: string, body: string): boolean {
  const error = checkAnnouncement(title, body);
  if (error) {
    set({ notice: notify(error, true) });
    return false;
  }
  const item: Announcement = { id: crypto.randomUUID(), title: title.trim(), body: body.trim(), createdAt: Date.now() };
  set({ announcements: [item, ...snapshot.announcements], notice: notify("공지를 올렸습니다.", false) });
  return true;
}

export function removeAnnouncement(id: string) {
  set({ announcements: snapshot.announcements.filter((a) => a.id !== id), notice: notify("공지를 내렸습니다.", false) });
}

// 배너 관리 (총관리자). 첫 화면 맨 위의 배너를 더하고, 고치고, 옮기고, 숨기고, 지운다.
export function saveBanner(id: string | null, draft: BannerDraft): boolean {
  const result = bannerRules.saveBanner(snapshot.topBanners, id, draft, `b-${crypto.randomUUID().slice(0, 8)}`);
  if (typeof result === "string") {
    set({ notice: notify(result, true) });
    return false;
  }
  set({ topBanners: result, notice: notify(id ? "배너를 고쳤습니다." : "배너를 더했습니다.", false) });
  return true;
}
export const removeBanner = (id: string) => set({ topBanners: bannerRules.removeBanner(snapshot.topBanners, id), notice: notify("배너를 지웠습니다.", false) });
export const moveBanner = (id: string, by: -1 | 1) => set({ topBanners: bannerRules.moveBanner(snapshot.topBanners, id, by) });
export const toggleBanner = (id: string) => set({ topBanners: bannerRules.toggleBanner(snapshot.topBanners, id) });

export const moveKind = (kind: BusinessKind, toId: string) => changeCategories(rules.moveKind(snapshot.categories, kind, toId), `${KINDS[kind].name} 업종을 옮겼습니다.`);

function patchBusiness(id: string, change: (b: Business) => Business) {
  set({ entries: snapshot.entries?.map((e) => (e.business.id === id ? { ...e, business: change(e.business) } : e)) ?? null });
}

/**
 * 계정으로 로그인한 사업주·총관리자가 그 가게를 다루면 바꾼 것을 DB에 저장한다. 그때 쓰는 연결을 돌려준다.
 * 예시 로그인(비밀번호 없이 고른 역할)이면 null이고, 바꾼 것은 이 브라우저에만 남는다.
 */
function saver(businessId: string) {
  const s = snapshot.session;
  return supabase && s?.account && canManage(s, businessId) ? supabase : null;
}

const findItem = (businessId: string, itemId: string) => snapshot.entries?.find((e) => e.business.id === businessId)?.business.menu.find((m) => m.id === itemId);
const patchItem = (businessId: string, itemId: string, change: (m: MenuItem) => MenuItem) =>
  patchBusiness(businessId, (b) => ({ ...b, menu: b.menu.map((m) => (m.id === itemId ? change(m) : m)) }));
const saveFailed = () => set({ notice: notify("저장하지 못했습니다. 연결을 확인하고 다시 시도해 주세요.", true) });

type Client = import("@supabase/supabase-js").SupabaseClient;

/** 저장소의 사진을 지운다. 실패해도 화면의 동작은 그대로 둔다. */
function dropPhotos(client: Client, paths: string[]) {
  if (paths.length) void client.storage.from("photos").remove(paths);
}

/** 사진들을 줄여 차례로 올리고 경로를 돌려준다. 하나라도 실패하면 이미 올린 것을 지우고 보여 줄 이유를 돌려준다. */
async function uploadPhotos(client: Client, kind: "menu" | "review", folder: string, files: File[]): Promise<string[] | string> {
  const paths: string[] = [];
  for (const file of files) {
    const blob = await shrinkPhoto(file);
    const bad = checkPhotoFile(blob);
    const path = photoPath(kind, folder, crypto.randomUUID(), blob.type);
    const result = bad ? null : await client.storage.from("photos").upload(path, blob, { contentType: blob.type, cacheControl: "31536000" });
    if (bad || !result || result.error) {
      dropPhotos(client, paths);
      return bad ?? "사진을 올리지 못했습니다. 잠시 뒤에 다시 시도해 주세요.";
    }
    paths.push(path);
  }
  return paths;
}

/** 업체가 메뉴를 미리 올려 둔다 (관리자 화면) */
export async function addMenuItem(businessId: string, name: string, price: number, note: string): Promise<boolean> {
  const error = checkMenuItem(name, price);
  if (error) {
    set({ notice: notify(error, true) });
    return false;
  }
  const item: MenuItem = { id: crypto.randomUUID(), name: name.trim(), price, note: note.trim() || undefined };
  const client = saver(businessId);
  if (client) {
    // 새 메뉴는 맨 뒤에 놓는다
    const last = await client.from("menu_items").select("sort").eq("business_id", businessId).order("sort", { ascending: false }).limit(1).maybeSingle();
    const saved = await client.from("menu_items").insert({ business_id: businessId, id: item.id, name: item.name, price, note: item.note ?? null, sort: (last.data?.sort ?? 0) + 1 });
    if (saved.error) {
      saveFailed();
      return false;
    }
  }
  patchBusiness(businessId, (b) => ({ ...b, menu: [...b.menu, item] }));
  set({ notice: notify(`${josa(item.name, "을/를")} 올렸습니다.`, false) });
  return true;
}

export async function removeMenuItem(businessId: string, itemId: string) {
  const client = saver(businessId);
  if (client) {
    const saved = await client.from("menu_items").delete().eq("business_id", businessId).eq("id", itemId);
    if (saved.error) return saveFailed();
    const photo = findItem(businessId, itemId)?.photo;
    if (photo) dropPhotos(client, [photo]);
  }
  patchBusiness(businessId, (b) => ({ ...b, menu: b.menu.filter((m) => m.id !== itemId) }));
  set({ notice: notify("내렸습니다.", false) });
}

/** 사업주가 손님 예약 화면의 단계 이름, 안내문, 예약 전 약속을 바꾼다 (관리자 화면). 빈 칸은 업종의 기본 문구로 돌아간다. */
export async function saveTexts(businessId: string, input: { slot: string; menu: string; notice: string; agree: string[] }): Promise<boolean> {
  const row = cleanTexts(input);
  if (typeof row === "string") {
    set({ notice: notify(row, true) });
    return false;
  }
  const client = saver(businessId);
  if (client) {
    // 권한이 없으면 오류 없이 0줄이 바뀌므로 바뀐 줄을 돌려받아 확인한다
    const saved = await client.from("businesses").update(row).eq("id", businessId).select("id");
    if (saved.error || !saved.data?.length) {
      saveFailed();
      return false;
    }
  }
  patchBusiness(businessId, (b) => ({ ...b, ...toTexts(row) }));
  set({ notice: notify("예약 안내를 저장했습니다.", false) });
  return true;
}

/** 메뉴 한 줄의 칸을 DB에 저장한다. 예시 로그인이면 저장하지 않고 성공으로 본다. */
async function saveItem(businessId: string, itemId: string, fields: Record<string, unknown>): Promise<boolean> {
  const client = saver(businessId);
  if (!client) return true;
  const saved = await client.from("menu_items").update(fields).eq("business_id", businessId).eq("id", itemId);
  if (saved.error) saveFailed();
  return !saved.error;
}

/** 사업주가 메뉴에 "인기" 표시를 켜고 끈다 (관리자 화면) */
export async function togglePopular(businessId: string, itemId: string) {
  const on = !findItem(businessId, itemId)?.popular;
  if (await saveItem(businessId, itemId, { popular: on })) patchItem(businessId, itemId, (m) => ({ ...m, popular: on || undefined }));
}

/** 사람을 고르는 업종: 그 사람이 그 시술을 하는지 켜고 끈다 (관리자 화면) */
export async function toggleService(businessId: string, itemId: string, slotId: string) {
  const item = findItem(businessId, itemId);
  if (!item) return;
  const except = canDo(item, slotId) ? [...(item.except ?? []), slotId] : (item.except ?? []).filter((id) => id !== slotId);
  if (await saveItem(businessId, itemId, { except_slots: except })) patchItem(businessId, itemId, (m) => ({ ...m, except }));
}

/** 메뉴의 사진을 올리거나 바꾸거나(file) 뺀다(null). 계정으로 로그인한 사업주·총관리자만 한다 (관리자 화면). */
export async function setMenuPhoto(businessId: string, itemId: string, file: File | null): Promise<boolean> {
  const client = saver(businessId);
  const item = findItem(businessId, itemId);
  if (!client || !item) {
    set({ notice: notify("사진은 계정으로 로그인한 사업주와 총관리자만 올릴 수 있습니다.", true) });
    return false;
  }
  let photo: string | null = null;
  if (file) {
    const up = checkPhotoPick([file], 1) ?? (await uploadPhotos(client, "menu", businessId, [file]));
    if (typeof up === "string") {
      set({ notice: notify(up, true) });
      return false;
    }
    photo = up[0];
  }
  const saved = await client.from("menu_items").update({ photo }).eq("business_id", businessId).eq("id", itemId);
  if (saved.error) {
    if (photo) dropPhotos(client, [photo]);
    saveFailed();
    return false;
  }
  if (item.photo) dropPhotos(client, [item.photo]);
  patchItem(businessId, itemId, (m) => ({ ...m, photo: photo ?? undefined }));
  set({ notice: notify(file ? "사진을 올렸습니다." : "사진을 뺐습니다.", false) });
  return true;
}

export function signIn(session: Session) {
  set({ session });
}

export function signOut() {
  // 계정의 권한으로 들어온 것이면 계정에서 로그아웃해야 한다. 그러지 않으면 다시 열 때 권한이 돌아온다.
  if (snapshot.session?.account) void logOut();
  else set({ session: null, notice: notify("로그아웃했습니다.", false) });
}

/** 손님이 업체를 저장하거나 저장을 푼다 */
export function toggleSaved(id: string) {
  const on = snapshot.saved.includes(id);
  set({
    saved: on ? snapshot.saved.filter((x) => x !== id) : [...snapshot.saved, id],
    notice: notify(on ? "저장을 풀었습니다." : "저장했습니다. 저장 탭에서 다시 볼 수 있습니다.", false),
  });
}

/** 지금 보고 있는 업체. 업체 화면(StoreScreen)이 넣어 준다. */
export const BusinessId = createContext("");

/** 지금 보고 있는 업체의 운영 데이터와 용어 */
export function useOps(): { ops: Ops | null; business: Business | null; labels: Labels; now: number; ready: boolean } {
  const id = useContext(BusinessId);
  const { entries, now } = usePlatform();
  const entry = entries?.find((e) => e.business.id === id);
  return {
    ops: entry?.ops ?? null,
    business: entry?.business ?? null,
    labels: KINDS[entry?.business.kind ?? "other"].labels,
    now,
    ready: entries !== null,
  };
}

/** 업체 하나에 동작을 적용하고 결과를 알림으로 보여 준다. 성공하면 true. */
export function dispatchTo(businessId: string, cmd: Command, done: string): boolean {
  const entry = snapshot.entries?.find((e) => e.business.id === businessId);
  if (!entry) return false;
  const now = Date.now();
  const result = applyCommand(entry.ops, cmd, now);
  if (!result.ok) {
    set({ notice: notify(result.error, true) });
    return false;
  }
  set({
    entries: snapshot.entries!.map((e) => (e === entry ? { ...e, ops: result.ops } : e)),
    now,
    notice: notify(done, false),
  });
  return true;
}

/** 지금 보고 있는 업체에 동작을 적용한다 (관리자 화면) */
export function useDispatch(): (cmd: Command, done: string) => boolean {
  const id = useContext(BusinessId);
  return useCallback((cmd, done) => dispatchTo(id, cmd, done), [id]);
}

/** 손님이 예약을 넣는다. 그 업체의 방문 목록에 방문 예정으로 들어간다. */
export function book(
  businessId: string,
  visit: { name: string; partySize: number; scheduledAt: number; phone?: string; note?: string; caution?: string; wantSlotId?: string; wantAuto?: boolean; order?: OrderLine[]; mood?: string; agreed?: string[] },
): boolean {
  const entry = snapshot.entries?.find((e) => e.business.id === businessId);
  if (!entry) return false;
  // 화면을 보는 사이에 다른 예약이 먼저 들어왔을 수 있다
  const at = [entry.ops, visit.scheduledAt, visit.partySize, KINDS[entry.business.kind].turnMin, Date.now()] as const;
  if (openSlots(...at) === 0) {
    set({ notice: notify("그 시간은 예약이 마감되었습니다. 다른 시간을 골라 주세요.", true) });
    return false;
  }
  if (visit.wantSlotId && !openSlotIds(...at).includes(visit.wantSlotId)) {
    set({ notice: notify("고른 자리가 방금 예약되었습니다. 다른 자리를 골라 주세요.", true) });
    return false;
  }
  // 고른 사람이 하지 않는 것이 섞여 있으면 받지 않는다 (화면을 보는 사이에 가게가 바꿨을 수 있다)
  const want = visit.wantSlotId;
  if (want && visit.order?.some((line) => entry.business.menu.some((m) => m.name === line.name && !canDo(m, want)))) {
    set({ notice: notify("고른 분이 하지 않는 것이 들어 있습니다. 다시 골라 주세요.", true) });
    return false;
  }
  // 가게의 약속에 모두 동의해야 받는다
  if (entry.business.agree?.some((item) => !visit.agreed?.includes(item))) {
    set({ notice: notify("예약 전 약속에 모두 동의해 주세요.", true) });
    return false;
  }
  const visitId = crypto.randomUUID();
  const ok = dispatchTo(businessId, { type: "add_visit", id: visitId, source: "reservation", ...visit }, "예약했습니다. 내 예약에서 확인할 수 있습니다.");
  if (ok) set({ bookings: [{ businessId, visitId }, ...snapshot.bookings] });
  return ok;
}

const patchReviews = (businessId: string, change: (list: Review[]) => Review[]) =>
  set({ entries: snapshot.entries?.map((e) => (e.business.id === businessId ? { ...e, reviews: change(e.reviews) } : e)) ?? null });

/**
 * 손님이 리뷰를 남긴다. 사진은 PHOTO.perReview장까지 붙인다.
 * DB를 쓰는 빌드에서는 로그인한 계정으로만 쓰고 저장한다. DB가 없는 빌드(예시 데이터)는 이 브라우저에만 남기고 사진은 받지 않는다.
 */
export async function addReview(businessId: string, name: string, rating: number, text: string, files: File[] = []): Promise<boolean> {
  const error = checkReview(rating, text) ?? checkPhotoPick(files, PHOTO.perReview);
  if (error || !snapshot.entries) {
    set({ notice: notify(error ?? "잠시 뒤에 다시 시도해 주세요.", true) });
    return false;
  }
  if (!API || !KEY) {
    const review: Review = { id: crypto.randomUUID(), name: name.trim() || "방문 손님", rating, text: text.trim(), createdAt: Date.now() };
    patchReviews(businessId, (list) => [review, ...list]);
    set({ notice: notify("리뷰를 등록했습니다.", false) });
    return true;
  }
  const account = snapshot.account;
  if (!supabase || !account) {
    set({ notice: notify("리뷰를 쓰려면 로그인하세요.", true) });
    return false;
  }
  const photos = files.length ? await uploadPhotos(supabase, "review", account.id, files) : [];
  if (typeof photos === "string") {
    set({ notice: notify(photos, true) });
    return false;
  }
  const saved = await supabase
    .from("reviews")
    .insert({ business_id: businessId, name: (name.trim() || account.name).slice(0, 20), rating, text: text.trim(), photos })
    .select("id, name, rating, text, created_at, user_id, photos")
    .single<ReviewRow>();
  if (saved.error || !saved.data) {
    dropPhotos(supabase, photos);
    saveFailed();
    return false;
  }
  const review = toReview(saved.data);
  patchReviews(businessId, (list) => [review, ...list]);
  set({ notice: notify("리뷰를 등록했습니다.", false) });
  return true;
}

/** 리뷰를 지운다. 쓴 사람 본인과 총관리자만 지울 수 있고, 그 규칙은 DB가 지킨다. 사진도 함께 지운다. */
export async function removeReview(businessId: string, review: Review): Promise<boolean> {
  const saved = await supabase?.from("reviews").delete().eq("id", review.id).select("id");
  if (!supabase || !saved || saved.error || !saved.data?.length) {
    set({ notice: notify("리뷰를 지우지 못했습니다. 다시 시도해 주세요.", true) });
    return false;
  }
  dropPhotos(supabase, review.photos ?? []);
  patchReviews(businessId, (list) => list.filter((r) => r.id !== review.id));
  set({ notice: notify("리뷰를 지웠습니다.", false) });
  return true;
}

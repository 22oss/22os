"use client";

import { useState } from "react";
import { EMPTY_BANNER, type BannerAction, type BannerDraft, type TopBanner } from "@/domain/banner";
import { canManagePlatform } from "@/domain/roles";
import { BackLink, NoAccess } from "@/ui/admin-gate";
import * as cls from "@/ui/classes";
import { BannerImage } from "@/ui/shop";
import { moveBanner, removeBanner, saveBanner, toggleBanner, usePlatform } from "@/ui/store";

// 앱에 들어 있는 배너용 이미지. 새 이미지는 아직 여기서 올릴 수 없어, 받은 것을 앱에 넣은 뒤 이 목록에 더한다.
const IMAGES = [
  { src: "/images/event-festival.jpg", name: "가족매장 콜라보 (축제 그림)" },
  { src: "/images/event-collab.jpg", name: "가족매장 콜라보 (혜택 안내)" },
  { src: "/images/parrot-cafe.jpg", name: "앵무새 카페 사진" },
];
const COLORS = ["#ffffff", "#f7efdc", "#e3f1f6", "#e9f5ef", "#f5e9ec", "#1f2937"];
const ACTIONS: { type: BannerAction["type"]; name: string; hint: string }[] = [
  { type: "none", name: "아무 일 없음", hint: "눌러도 반응하지 않는 배너" },
  { type: "link", name: "연결 페이지로 가기", hint: "가게, 카테고리, 바깥 주소" },
  { type: "detail", name: "안내 창 열기", hint: "이미지의 내용을 글로 보여 주는 창" },
];

const actionText = (a: BannerAction) => (a.type === "link" ? `${a.href}(으)로 이동` : a.type === "detail" ? `안내 창 "${a.title}"` : "아무 일 없음");

/** 배너 하나를 만들거나 고치는 칸. 고치는 동안 오른쪽(휴대폰에서는 위)에 손님에게 보일 모양이 그대로 나온다. */
function Editor({ id, start, links, onClose }: { id: string | null; start: BannerDraft; links: { href: string; name: string }[]; onClose: () => void }) {
  const [d, setD] = useState<BannerDraft>(start);
  // 이전 값에 이어서 바꾼다. 한 번에 두 칸이 바뀌어도 앞의 것이 지워지지 않는다.
  const put = (change: Partial<BannerDraft>) => setD((before) => ({ ...before, ...change }));
  const a = d.action;
  const label = "flex flex-col gap-1 text-sm";

  return (
    <form
      className={`${cls.card} flex flex-col gap-4 border-brand`}
      onSubmit={(e) => {
        e.preventDefault();
        if (saveBanner(id, d)) onClose();
      }}
    >
      <h2 className="text-lg font-bold">{id ? "배너 고치기" : "새 배너"}</h2>

      <div className="grid gap-4 desktop:grid-cols-2">
        <div className="flex flex-col gap-3">
          <label className={label}>
            <span className="text-muted">배너 이름 (관리용, 손님에게는 보이지 않습니다)</span>
            <input value={d.name} onChange={(e) => put({ name: e.target.value })} required maxLength={40} placeholder="예: 연말 모임 이벤트" className={cls.field} />
          </label>
          <label className={label}>
            <span className="text-muted">이미지</span>
            <input value={d.src} onChange={(e) => put({ src: e.target.value })} required list="banner-images" maxLength={300} placeholder="/images/… 또는 https://…" className={cls.field} />
            <span className="text-xs text-muted">칸을 누르면 앱에 들어 있는 이미지를 고를 수 있습니다. 새 이미지는 과제 보드의 게시판에 올려 주시면 앱에 넣습니다. 권장 크기는 1600 × 900 px입니다.</span>
          </label>
          <label className={label}>
            <span className="text-muted">설명 (이미지 안의 글을 보지 못하는 손님에게 읽어 주는 글)</span>
            <textarea value={d.alt} onChange={(e) => put({ alt: e.target.value })} required rows={2} maxLength={300} className={`${cls.field} py-2.5`} />
          </label>
          <label className={label}>
            <span className="text-muted">이미지 출처 (선택)</span>
            <input value={d.credit ?? ""} onChange={(e) => put({ credit: e.target.value })} maxLength={40} placeholder="예: Gemini AI 생성" className={cls.field} />
          </label>
        </div>

        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-1 text-sm">
            <span className="text-muted">미리 보기</span>
            <div className="relative aspect-[16/9] w-full overflow-hidden rounded-3xl border border-line" style={{ backgroundColor: d.bg }}>
              {d.src.startsWith("/") || d.src.startsWith("https://") ? <BannerImage banner={d} /> : <span className="absolute inset-0 grid place-items-center text-sm text-muted">이미지를 고르면 여기에 보입니다</span>}
            </div>
          </div>
          <fieldset className="flex flex-col gap-1 text-sm">
            <legend className="text-muted">바탕색 (이미지 둘레에 남는 자리)</legend>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              {COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-label={`바탕색 ${c}`}
                  aria-pressed={d.bg === c}
                  onClick={() => put({ bg: c })}
                  className={`size-9 rounded-full border ${d.bg === c ? "border-brand ring-2 ring-brand" : "border-line"}`}
                  style={{ backgroundColor: c }}
                />
              ))}
              <input type="color" aria-label="바탕색 직접 고르기" value={d.bg} onChange={(e) => put({ bg: e.target.value })} className="size-9 cursor-pointer rounded-full border border-line bg-surface p-0.5" />
            </div>
          </fieldset>
          <fieldset className="flex flex-col gap-1 text-sm">
            <legend className="text-muted">이미지 맞춤</legend>
            <div className="mt-1 flex gap-2">
              {(
                [
                  ["contain", "전체가 보이게"],
                  ["cover", "칸을 꽉 채우게 (넘치면 잘림)"],
                ] as const
              ).map(([fit, text]) => (
                <button key={fit} type="button" aria-pressed={d.fit === fit} onClick={() => put({ fit })} className={`min-h-11 flex-1 rounded-xl border px-3 text-sm font-semibold ${d.fit === fit ? "border-brand bg-brand-soft text-brand" : "border-line bg-surface"}`}>
                  {text}
                </button>
              ))}
            </div>
          </fieldset>
        </div>
      </div>

      <fieldset className="flex flex-col gap-3 rounded-xl bg-canvas p-3">
        <legend className="sr-only">배너를 눌렀을 때</legend>
        <span className="text-sm font-bold" aria-hidden="true">
          배너를 눌렀을 때
        </span>
        <div className="grid gap-2 tablet:grid-cols-3">
          {ACTIONS.map((x) => (
            <button
              key={x.type}
              type="button"
              aria-pressed={a.type === x.type}
              onClick={() => put({ action: x.type === "link" ? { type: "link", href: "" } : x.type === "detail" ? { type: "detail", title: "", body: "" } : { type: "none" } })}
              className={`flex min-h-14 flex-col justify-center rounded-xl border px-3 py-2 text-left ${a.type === x.type ? "border-brand bg-brand-soft" : "border-line bg-surface"}`}
            >
              <span className="text-sm font-semibold">{x.name}</span>
              <span className="text-xs text-muted">{x.hint}</span>
            </button>
          ))}
        </div>

        {a.type === "link" && (
          <label className={label}>
            <span className="text-muted">연결 페이지</span>
            <input value={a.href} onChange={(e) => put({ action: { type: "link", href: e.target.value } })} required list="banner-links" maxLength={300} placeholder="/store/parrot 또는 https://…" className={cls.field} />
            <span className="text-xs text-muted">칸을 누르면 가게와 카테고리를 고를 수 있습니다. 바깥 주소(https://)는 새 창에서 열립니다.</span>
          </label>
        )}

        {a.type === "detail" && (
          <>
            <label className={label}>
              <span className="text-muted">안내 창 제목</span>
              <input value={a.title} onChange={(e) => put({ action: { ...a, title: e.target.value } })} required maxLength={60} className={cls.field} />
            </label>
            <label className={label}>
              <span className="text-muted">안내 창 내용 (줄을 바꾸면 그대로 보입니다)</span>
              <textarea value={a.body} onChange={(e) => put({ action: { ...a, body: e.target.value } })} required rows={8} maxLength={2000} className={`${cls.field} py-2.5`} />
            </label>
            <label className="flex min-h-11 items-center gap-2 text-sm font-semibold">
              <input type="checkbox" className="size-5" checked={!!a.button} onChange={(e) => put({ action: { ...a, button: e.target.checked ? { label: "", href: "" } : undefined } })} />
              창 아래에 연결 버튼 두기
            </label>
            {a.button && (
              <div className="grid gap-3 tablet:grid-cols-2">
                <label className={label}>
                  <span className="text-muted">버튼 글자</span>
                  <input value={a.button.label} onChange={(e) => put({ action: { ...a, button: { ...a.button!, label: e.target.value } } })} required maxLength={20} placeholder="예: 예약하러 가기" className={cls.field} />
                </label>
                <label className={label}>
                  <span className="text-muted">버튼의 연결 페이지</span>
                  <input value={a.button.href} onChange={(e) => put({ action: { ...a, button: { ...a.button!, href: e.target.value } } })} required list="banner-links" maxLength={300} placeholder="/store/parrot" className={cls.field} />
                </label>
              </div>
            )}
          </>
        )}
      </fieldset>

      <label className="flex min-h-11 items-center gap-2 text-sm font-semibold">
        <input type="checkbox" className="size-5" checked={!d.hidden} onChange={(e) => put({ hidden: e.target.checked ? undefined : true })} />
        손님 화면에 보이기
      </label>

      <div className="flex gap-2">
        <button type="submit" className={`${cls.primary} min-h-12 flex-[2]`}>
          {id ? "고친 내용 저장" : "배너 추가"}
        </button>
        <button type="button" className={`${cls.plain} min-h-12 flex-1`} onClick={onClose}>
          취소
        </button>
      </div>

      <datalist id="banner-images">
        {IMAGES.map((x) => (
          <option key={x.src} value={x.src}>
            {x.name}
          </option>
        ))}
      </datalist>
      <datalist id="banner-links">
        {links.map((x) => (
          <option key={x.href} value={x.href}>
            {x.name}
          </option>
        ))}
      </datalist>
    </form>
  );
}

/** 총관리자가 첫 화면 맨 위의 배너를 관리한다: 더하기, 고치기, 순서 바꾸기, 숨기기, 지우기 */
export function BannerBoard() {
  const { topBanners, entries, categories, session } = usePlatform();
  // 고치고 있는 배너의 id. "new"는 새 배너, null은 닫힘
  const [editing, setEditing] = useState<string | null>(null);
  // 지우기를 한 번 눌러 확인을 기다리는 배너
  const [asking, setAsking] = useState<string | null>(null);
  if (!canManagePlatform(session)) return <NoAccess signedIn={session !== null} />;

  const links = [
    ...(entries ?? []).map(({ business }) => ({ href: `/store/${business.id}`, name: business.name })),
    ...categories.map((c) => ({ href: `/category/${c.id}`, name: `${c.name} 둘러보기` })),
    { href: "/category/all", name: "전체 둘러보기" },
  ];
  const editor = (b: TopBanner | null) => {
    const start: BannerDraft = b ? { name: b.name, src: b.src, alt: b.alt, bg: b.bg, fit: b.fit, credit: b.credit, hidden: b.hidden, action: b.action } : EMPTY_BANNER;
    return <Editor key={b?.id ?? "new"} id={b?.id ?? null} start={start} links={links} onClose={() => setEditing(null)} />;
  };
  const shown = topBanners.filter((b) => !b.hidden).length;

  return (
    <div className="flex flex-col gap-4">
      <BackLink />
      <section className={`${cls.card} flex flex-col gap-3`}>
        <div>
          <h1 className="text-lg font-bold">배너 관리</h1>
          <p className="text-sm text-muted">
            손님의 첫 화면 맨 위에 걸리는 배너입니다. 위에 있는 것부터 차례로 보이고, 휴대폰에서는 5초마다 다음 배너로 넘어갑니다. 지금 {topBanners.length}개 가운데 {shown}개가 보이고 있습니다.
          </p>
        </div>
        {editing === null && (
          <button type="button" className={`${cls.primary} self-start`} onClick={() => setEditing("new")}>
            배너 추가
          </button>
        )}
      </section>

      {editing === "new" && editor(null)}

      {topBanners.length === 0 ? (
        <p className={`${cls.card} p-8 text-center text-sm text-muted`}>등록된 배너가 없습니다. 손님의 첫 화면에 배너 자리가 나오지 않습니다.</p>
      ) : (
        <ol className="flex flex-col gap-3">
          {topBanners.map((b, i) =>
            editing === b.id ? (
              <li key={b.id}>{editor(b)}</li>
            ) : (
              <li key={b.id} className={`${cls.card} grid gap-4 tablet:grid-cols-[14rem_minmax(0,1fr)] ${b.hidden ? "opacity-70" : ""}`}>
                <div className="relative aspect-[16/9] w-full overflow-hidden rounded-xl border border-line" style={{ backgroundColor: b.bg }}>
                  <BannerImage banner={b} />
                </div>
                <div className="flex min-w-0 flex-col gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold tabular-nums text-muted">{i + 1}</span>
                      <h2 className="break-words font-bold">{b.name}</h2>
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${b.hidden ? "bg-gray-200 text-gray-700" : "bg-brand-soft text-brand"}`}>{b.hidden ? "숨김" : "보이는 중"}</span>
                    </div>
                    <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
                      <dt className="text-muted">누르면</dt>
                      <dd className="break-words font-semibold">{actionText(b.action)}</dd>
                      <dt className="text-muted">설명</dt>
                      <dd className="break-words">{b.alt}</dd>
                      {b.credit && (
                        <>
                          <dt className="text-muted">출처</dt>
                          <dd>{b.credit}</dd>
                        </>
                      )}
                    </dl>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button type="button" className={cls.primary} onClick={() => setEditing(b.id)}>
                      수정
                    </button>
                    <button type="button" className={cls.plain} onClick={() => toggleBanner(b.id)}>
                      {b.hidden ? "보이기" : "숨기기"}
                    </button>
                    <button type="button" className={cls.plain} disabled={i === 0} aria-label={`${b.name} 앞으로 옮기기`} onClick={() => moveBanner(b.id, -1)}>
                      ↑ 앞으로
                    </button>
                    <button type="button" className={cls.plain} disabled={i === topBanners.length - 1} aria-label={`${b.name} 뒤로 옮기기`} onClick={() => moveBanner(b.id, 1)}>
                      ↓ 뒤로
                    </button>
                    {asking === b.id ? (
                      <>
                        <button
                          type="button"
                          className={cls.danger}
                          onClick={() => {
                            removeBanner(b.id);
                            setAsking(null);
                          }}
                        >
                          정말 삭제
                        </button>
                        <button type="button" className={cls.plain} onClick={() => setAsking(null)}>
                          취소
                        </button>
                      </>
                    ) : (
                      <button type="button" className={cls.danger} onClick={() => setAsking(b.id)}>
                        삭제
                      </button>
                    )}
                  </div>
                </div>
              </li>
            ),
          )}
        </ol>
      )}

      <section className={`${cls.card} flex flex-col gap-1 text-sm text-muted`}>
        <h2 className="font-bold text-ink">아직 여기서 못 하는 것</h2>
        <p>이미지 파일을 직접 올리는 것(로그인이 붙은 뒤), 첫 방문 때 자동으로 뜨는 팝업, 노출 기간 예약입니다. 여기서 바꾼 내용은 아직 이 브라우저에만 있어 새로고침하면 처음 상태로 돌아갑니다.</p>
      </section>
    </div>
  );
}

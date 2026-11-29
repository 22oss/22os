"use client";

import Link from "next/link";
import { canEnterAdmin } from "@/domain/roles";
import { NoAccess } from "@/ui/admin-gate";
import * as cls from "@/ui/classes";
import { usePlatform } from "@/ui/store";

// 같은 내용이 docs/image-guide.md에 있다. 숫자를 바꾸면 두 곳을 함께 고친다.
const GUIDE: { name: string; where: string; size: string; ratio: string; file: string; frame: string; safe: string; safeText: string; rules: string[] }[] = [
  {
    name: "이벤트 배너",
    where: "첫 화면의 검색 바로 아래. 여러 장이면 휴대폰에서는 한 장씩 넘어가고 PC에서는 두 장이 나란히 보입니다.",
    size: "1600 × 900 px",
    ratio: "16:9",
    file: "JPG, 300KB 이하",
    frame: "aspect-[16/9]",
    safe: "inset-[5%]",
    safeText: "글자와 로고는 이 안에",
    rules: [
      "휴대폰에서는 가로 약 360px, 세로 약 200px로 줄어듭니다. 글자 높이를 이미지 높이의 12분의 1(900px 기준 75px) 이상으로 잡아야 읽힙니다.",
      "유의 사항이나 참여 방법처럼 긴 내용은 이미지에 넣지 말고 글로 따로 주세요. 배너를 누르면 열리는 창에 글로 들어갑니다.",
      "모서리가 둥글게 잘립니다. 네 변에서 5% 안쪽에 글자와 로고를 둡니다.",
      "다른 비율로 만들면 잘리지는 않지만 둘레에 빈 색이 생깁니다.",
    ],
  },
  {
    name: "가게 표지 사진",
    where: "가게 카드(첫 화면, 둘러보기, 저장)와 가게 페이지 맨 위.",
    size: "1600 × 900 px 이상",
    ratio: "16:9 (가로로 긴 사진)",
    file: "JPG, 300KB 이하",
    frame: "aspect-[16/9]",
    safe: "inset-x-0 top-1/3 bottom-1/3",
    safeText: "가장 넓은 화면에서는 이 띠만 보입니다",
    rules: [
      "자리가 늘 가로로 길어서 사진의 위아래가 잘립니다. 가게 카드는 세로 144px, 가게 페이지는 세로 176~224px입니다.",
      "보여 주고 싶은 것을 사진 세로의 가운데 3분의 1 안에 둡니다.",
      "글자를 넣지 않습니다. 잘리는 위치가 화면마다 달라 글자가 잘립니다.",
      "오른쪽 위에는 저장(하트) 버튼, 왼쪽 아래에는 출처 표시가 올라옵니다.",
    ],
  },
  {
    name: "앱 아이콘",
    where: "홈 화면에 추가했을 때의 아이콘. 로고가 바뀔 때만 다시 만듭니다.",
    size: "512 × 512 px",
    ratio: "1:1",
    file: "PNG, 50KB 이하",
    frame: "aspect-square max-w-40",
    safe: "inset-[14%] rounded-full",
    safeText: "로고는 이 안에",
    rules: ["안드로이드는 아이콘을 동그랗게 잘라 냅니다. 네 변에 14%씩 여백을 둡니다.", "배경은 불투명하게 채웁니다. 투명한 부분은 기기마다 검게 나올 수 있습니다."],
  },
];

/** 앱에 들어가는 이미지를 만들 때 보는 크기 기준 */
export function ImageGuide() {
  const { session } = usePlatform();
  if (!canEnterAdmin(session)) return <NoAccess signedIn={session !== null} />;

  return (
    <div className="flex flex-col gap-4">
      <section className={`${cls.card} flex flex-col gap-1`}>
        <Link href="/admin" className="self-start text-sm font-semibold text-muted underline underline-offset-4">
          업체 목록으로
        </Link>
        <h1 className="text-lg font-bold">이미지 사이즈 가이드</h1>
        <p className="text-sm text-muted">
          앱에 들어가는 이미지를 만들거나 고를 때의 기준입니다. 올린 이미지는 앱이 화면 크기에 맞춰 자동으로 줄여서 보여 주니, 아래의 권장 크기 한 가지로만 만들면 됩니다.
        </p>
      </section>

      <ul className="grid gap-4 desktop:grid-cols-3">
        {GUIDE.map((g) => (
          <li key={g.name} className={`${cls.card} flex flex-col gap-3`}>
            <div>
              <h2 className="text-lg font-bold">{g.name}</h2>
              <p className="text-sm text-muted">{g.where}</p>
            </div>
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 rounded-xl bg-canvas p-3 text-sm">
              <dt className="text-muted">권장 크기</dt>
              <dd className="font-bold tabular-nums">{g.size}</dd>
              <dt className="text-muted">비율</dt>
              <dd className="font-semibold">{g.ratio}</dd>
              <dt className="text-muted">파일</dt>
              <dd className="font-semibold">{g.file}</dd>
            </dl>
            {/* 이미지의 모양과, 그 안에서 안전한 자리 */}
            <div role="img" aria-label={`${g.name}의 비율 ${g.ratio}. ${g.safeText}`} className={`relative w-full rounded-xl bg-gray-200 ${g.frame}`}>
              <span className={`absolute grid place-items-center border-2 border-dashed border-brand bg-brand-soft/70 px-2 text-center text-xs font-semibold text-brand ${g.safe}`}>{g.safeText}</span>
            </div>
            <ul className="list-disc space-y-1.5 pl-5 text-sm">
              {g.rules.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
          </li>
        ))}
      </ul>

      <section className={`${cls.card} flex flex-col gap-2`}>
        <h2 className="text-lg font-bold">공통</h2>
        <ul className="list-disc space-y-1.5 pl-5 text-sm">
          <li>사진과 그림은 JPG(품질 80 안팎), 로고와 아이콘은 PNG로 만듭니다. 색 공간은 sRGB입니다.</li>
          <li>출처를 함께 알려 주세요. 직접 찍었는지, 어느 사이트의 사진인지와 사용 조건, AI로 만들었다면 도구 이름입니다. 앱에 출처로 표시합니다.</li>
          <li>사람 얼굴이 나온 사진은 그 사람의 동의를 받은 것만 씁니다.</li>
          <li>메뉴·리뷰 사진은 아직 올릴 수 없습니다. 로그인이 붙은 뒤에 정사각형(1080 × 1080 px)으로 받을 예정입니다.</li>
          <li>지금은 과제 보드의 게시판에 이미지를 올리고, 어디에 쓸지와 출처를 함께 적어 주시면 반영합니다.</li>
        </ul>
      </section>
    </div>
  );
}

<img src="docs/brand/22os-logo.svg" alt="22OS" height="48">

22OS는 손님과 가게를 예약으로 잇는 플랫폼이다. 손님에게는 가게를 찾아 예약하고 평가하는 앱이고, 가게에는 그 예약을 받아 자리와 요청을 운영하는 관리자 화면이다. 22는 "너와 나"를 뜻한다.

- 서비스: [22os.vercel.app](https://22os.vercel.app)
- 요구사항: [docs/prd.md](docs/prd.md)
- 계획: [docs/plan.md](docs/plan.md)
- 기획 자료 정리: [docs/dev-summary.md](docs/dev-summary.md)

## 지금 상태

가게 정보(가게, 자리, 메뉴, 리뷰, 배너)는 **Supabase DB에서 읽는다.** 들어 있는 것은 예시 가게 아홉 곳이고, 누구나 읽기만 할 수 있다.

그 밖의 것은 아직 브라우저 메모리에만 있다. 예약, 자리 상태, 요청, 그리고 관리자 화면에서 바꾼 것은 새로 고치면 처음으로 돌아가고 다른 기기와 공유되지 않는다. 로그인도 예시 계정이라 관리자 화면이 실제로 잠겨 있지 않다.

다음 순서는 소셜 로그인, 예약과 운영 데이터를 DB에 저장하는 것(실시간 반영), 권한을 DB에서 강제하는 것이다.

## 화면

손님용 앱. 휴대폰은 아래 탭, PC는 위쪽 메뉴로 이동한다.

| 주소 | 화면 |
| --- | --- |
| `/` | 첫 화면: 검색, 홍보 배너, 카테고리, 평점 높은 곳 |
| `/category/[kind]` | 둘러보기: 카테고리, 검색어, 정렬, 오늘 예약 가능, 지역 |
| `/store/[store]` | 가게 페이지: 소개, 예약, 메뉴와 리뷰 |
| `/bookings` | 내 예약: 상태 확인, 취소, 리뷰 쓰기 |
| `/saved` | 저장한 곳 |
| `/my`, `/settings` | 마이, 설정 |

관리자 화면. 업체 하나를 운영하는 화면은 모든 업종이 같이 쓰고, 업종에 따라 용어만 바뀐다.

| 주소 | 화면 |
| --- | --- |
| `/admin/login` | 예시 로그인: 총관리자 또는 사업주 |
| `/admin` | 업체 목록, 업체 추가 (총관리자) |
| `/admin/[store]` | 오늘 온 손님: 예약 등록, 방문 확인, 자리 배정 |
| `/admin/[store]/slots` | 자리 현황판(배치도) |
| `/admin/[store]/requests` | 할 일·요청: 필수 확인, 나중에 처리, 지연 표시 |
| `/admin/[store]/menu` | 메뉴 올리기 |
| `/admin/[store]/summary` | 결산: 예약 건수와 인원, 다가오는 7일, 미리 고른 메뉴의 예상 금액 |

손님 화면에는 관리자로 가는 링크가 없다. 마이 → 설정에서 "정보"를 2초 안에 다섯 번 누르면 관리자 로그인이 열린다.

## 예약 방식

테이블 수 기준 시간대 예약이다. 예약 한 건은 업종별 이용 시간(음식점 90분) 동안 자리 하나를 차지하고, 그 인원이 앉을 자리가 남은 시간만 고를 수 있다.

예약은 단계별 탭으로 받고, 업종에 따라 고르는 것이 다르다.

| 업종 | 단계 |
| --- | --- |
| 음식점, 카페, PC방, 코워킹, 기타 | 일정 → 자리(배치도) → 메뉴 → 예약자 |
| 미용실·네일샵 | 디자이너 → 시술 → 일정 → 예약자 (디자이너마다 하는 시술이 다를 수 있음) |
| 부동산 | 담당 중개사 → 상담 → 일정 → 예약자 |

손님이 넣은 예약은 그 업체의 "오늘 온 손님"에 바로 들어온다. 손님이 미리 고른 메뉴와 가게에 전한 말은 자리에 앉는 순간 그 자리의 요청으로 접수된다.

## 개발

Node 24와 npm을 쓴다.

```bash
npm install
npm run dev     # http://localhost:3000
npm test        # 도메인 규칙 테스트
npm run lint
npm run build
```

Supabase 연결 값 두 개는 저장소의 [.env](.env)에 들어 있어 따로 설정할 것이 없다. 둘 다 브라우저에 그대로 내려가는 공개용 값이다. 다른 프로젝트에 붙여 보려면 `.env.local`에 같은 이름으로 적으면 그 값이 먼저 쓰이고, 두 값을 비워 두면 예시 데이터로 동작한다. secret 키와 DB 비밀번호는 이 저장소 어디에도 넣지 않는다.

사장님 요약의 리뷰 분석은 Claude API를 쓴다. 키는 비밀 값이라 저장소에 넣지 않고 서버의 환경 변수 `ANTHROPIC_API_KEY`로 준다(배포본은 Vercel 대시보드, 로컬은 `.env.local`). 키가 없으면 분석 버튼이 "키를 넣어야 합니다"라고 알려 주고 나머지는 그대로 동작한다.

DB의 표와 접근 규칙은 `supabase/migrations/`의 SQL이 정한다. 바꿀 때는 `npx supabase migration new <이름>`으로 파일을 더하고, 프로젝트 멤버가 `npx supabase db push --remote`로 적용한다.

Next.js 16(App Router), React 19, Tailwind CSS 4, TypeScript, Supabase(Postgres). Next.js가 익숙한 버전과 다를 수 있으니 코드를 쓰기 전에 `node_modules/next/dist/docs/`의 문서를 본다([AGENTS.md](AGENTS.md)).

## 구조

```text
src/domain/        화면과 무관한 규칙. 테스트가 여기에 있다
  transitions.ts   방문·자리·요청의 상태 전이 표
  ops.ts           운영 동작(applyCommand), 시간대별 남은 자리 계산
  business.ts      업종, 업종별 용어와 예약 방식, 메뉴, 리뷰
  roles.ts         권한: 총관리자, 사업주, 일반회원
  summary.ts       결산 숫자
  catalog.ts       DB에서 읽은 가게 정보를 화면이 쓰는 모양으로 바꾼다
  sample.ts        예시 업체 9곳 (테스트, 그리고 아직 DB에 없는 운영 상태)
src/ui/            화면이 함께 쓰는 것
  store.ts         화면이 구독하는 상태. 가게 정보를 DB에서 읽어 온다
  floor-plan.tsx   배치도
src/app/(app)/     손님용 앱
src/app/admin/     관리자 화면
supabase/          DB 마이그레이션(표, 접근 규칙, 예시 데이터)
docs/              PRD, 계획, 화면 캡처, 로고
```

규칙은 `src/domain`의 순수 함수에 두고 화면은 그 결과만 그린다. 서버를 붙일 때 같은 함수를 서버에서도 쓰기 위해서다.

## 작업 방식

- 기능마다 브랜치를 만들고 PR로 올린다. PR마다 lint와 테스트가 돌고, Claude가 한국어로 코드 리뷰를 단다([CLAUDE.md](CLAUDE.md)).
- `main`에 머지하면 Vercel이 production으로 배포하고, PR에는 preview 주소가 붙는다. preview를 보려면 Vercel 프로젝트의 멤버여야 한다.
- 저장소가 public이다. 비밀값과 실제 고객 정보는 커밋하지 않는다.

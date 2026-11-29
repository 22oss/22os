# 소셜 로그인 설정 (구글, 카카오)

22OS의 손님 로그인은 Supabase Auth가 맡는다. 코드는 준비되어 있고(PR #46), 아래 설정을 마치면 마이 탭에 "구글로 로그인", "카카오로 로그인" 버튼이 나타난다. 켜 둔 방법만 버튼으로 나온다.

구글부터 하는 것을 권한다. 콘솔 작업이 짧아서 로그인이 한 바퀴 도는지 먼저 확인할 수 있다.

## 누가, 어떤 계정으로 하나

| 할 일 | 계정 |
| --- | --- |
| Supabase 대시보드 설정 | `22os` 조직의 멤버. 메뉴가 잠겨 있으면 조직 소유자가 한다. |
| Google Cloud Console에서 OAuth 앱 만들기 | 아무 구글 계정. 팀원 계정일 필요가 없다. |
| Kakao Developers에서 앱 만들기 | 아무 카카오 계정. 팀원 계정일 필요가 없다. |
| Vercel | 할 일이 없다. |

앱을 만든 계정이 그 앱의 주인이 된다. 나중에 팀 계정으로 옮기거나 멤버를 더할 수 있으니 지금은 편한 계정으로 만들어도 된다.

## 미리 알아 둘 주소

| 이름 | 값 |
| --- | --- |
| 콜백 주소 (구글·카카오 콘솔에 등록) | `https://voxnjgvokngcmqoivjhx.supabase.co/auth/v1/callback` |
| 서비스 주소 | `https://22os.vercel.app` |

콜백 주소는 Supabase 대시보드의 Authentication → Sign In / Providers에서 구글이나 카카오를 펼치면 **Callback URL** 옆의 Copy로도 복사할 수 있다.

## 1. Supabase: 로그인 뒤 돌아올 주소

Supabase 대시보드 → Authentication → URL Configuration

1. **Site URL**을 `https://22os.vercel.app`으로 바꾼다.
2. **Redirect URLs**에 두 줄을 더한다.
   - `https://22os.vercel.app/**`
   - `http://localhost:3000/**`

이 설정이 빠지면 로그인한 뒤 `localhost`로 돌아가 빈 화면이 나온다.

## 2. 구글

Google Cloud Console (console.cloud.google.com)

1. 프로젝트를 하나 만든다(이름은 `22os` 정도).
2. Google Auth Platform → **Clients** → **Create a new OAuth client ID**. 처음이면 앱 이름과 지원 이메일을 묻는 화면(Branding)이 먼저 나온다.
3. Application type은 **Web application**.
4. **Authorized JavaScript origins**: `https://22os.vercel.app`
5. **Authorized redirect URIs**: 위의 콜백 주소
6. **Create**를 누르면 **Client ID**와 **Client Secret**이 나온다.

Supabase 대시보드 → Authentication → Sign In / Providers → **Google**

7. 켜고, Client ID와 Client Secret을 넣고 저장한다.

앱이 "테스트" 상태이면 테스트 사용자로 등록한 구글 계정만 로그인할 수 있다. 로그인이 막히면 Google Auth Platform → **Audience**에서 본인 계정을 테스트 사용자로 더하거나 앱을 게시한다. (이 항목은 Supabase 문서에 없는 내용이라, 화면이 다르면 구글 콘솔의 안내를 따른다.)

## 3. 카카오

Kakao Developers (developers.kakao.com). 메뉴 이름은 Supabase 공식 문서의 영어 표기이고, 한국어 화면에서는 "앱 설정", "제품 설정"처럼 보인다.

1. **App** → **Create app**으로 앱을 만든다.
2. **App Settings → App → Platform Key**에서 **REST API key**를 누른다. 이 키가 Client ID다.
3. 같은 화면의 **Kakao Login Redirect URI**에 위의 콜백 주소를 넣고 저장한다.
4. 같은 화면에서 **Kakao Login Client Secret** 코드를 확인하고 **활성화**한다.
5. **Product Settings → Kakao Login → General**에서 State를 **ON**으로 바꾼다.
6. **Product Settings → Kakao Login → Consent Items**에서 `profile_nickname`과 `profile_image`를 설정한다.

Supabase 대시보드 → Authentication → Sign In / Providers → **Kakao**

7. 켜고, Client ID(REST API key)와 Client Secret을 넣는다.
8. **Allow users without an email**을 켜고 저장한다.

8번을 빠뜨리면 안 된다. 카카오의 이메일 동의항목(`account_email`)은 비즈 앱으로 전환해야 쓸 수 있다. 22OS는 계정을 이메일이 아니라 ID로 구분하므로 이메일 없이 받아도 된다. 나중에 이메일이 필요해지면 앱의 Business Information을 채워 비즈 앱으로 전환한 뒤 동의항목에 `account_email`을 더한다.

## 4. 확인

1. PR #46이 머지되어 있어야 버튼이 보인다.
2. `https://22os.vercel.app/my`를 연다. 켜 둔 방법의 버튼이 나온다.
3. 버튼을 눌러 로그인하면 마이 탭으로 돌아오고, "손님" 자리에 이름이 나온다.
4. "로그아웃"을 누르면 다시 버튼이 나온다.

지금은 로그인해도 이름이 보이는 것까지다. 예약·저장·리뷰를 계정에 묶는 것, 사진 올리기, 관리자 권한은 로그인이 확인된 다음 단계다.

## 잘 안 될 때

| 증상 | 볼 곳 |
| --- | --- |
| 버튼이 안 보인다 | Supabase의 Providers에서 켜고 저장했는지. PR #46이 머지됐는지. |
| 로그인 뒤 `localhost`로 간다 | 1번의 Site URL과 Redirect URLs. |
| 구글에서 `redirect_uri_mismatch` | 구글 콘솔의 Authorized redirect URIs가 콜백 주소와 글자 하나까지 같은지. |
| 구글에서 "액세스 차단됨" | Audience의 테스트 사용자에 본인 계정이 있는지. |
| 카카오에서 `KOE006` | Kakao Login Redirect URI가 콜백 주소와 같은지. |
| 카카오에서 동의항목 오류 | 6번의 동의항목과 8번의 Allow users without an email. |

## 비밀 값

Client Secret은 Supabase 대시보드에만 넣는다. 저장소, 채팅, 보드에는 적지 않는다. Client ID는 공개되어도 되는 값이다.

## 참고

- [Login with Google (Supabase Docs)](https://supabase.com/docs/guides/auth/social-login/auth-google)
- [Login with Kakao (Supabase Docs)](https://supabase.com/docs/guides/auth/social-login/auth-kakao)
- [Redirect URLs (Supabase Docs)](https://supabase.com/docs/guides/auth/redirect-urls)

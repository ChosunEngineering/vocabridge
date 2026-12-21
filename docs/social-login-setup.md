# 로그인 설정 (v10.5: Google 로그인만 사용)

v10.5부터 앱의 로그인 창에는 **Google로 계속하기** 버튼 하나만 보입니다. 카카오 버튼과 이메일·비밀번호 입력칸은 숨겨 두었습니다. 코드는 남아 있어서 필요하면 다시 켤 수 있습니다(아래 "다시 켜기" 참고).

## Google 로그인 켜기 (약 5분, 2곳)
**① Google Cloud Console** → API 및 서비스 → 사용자 인증 정보 → OAuth 클라이언트 ID 만들기 (유형: 웹 애플리케이션)
- 승인된 JavaScript 원본: `https://vocabridge.vercel.app`
- 승인된 리디렉션 URI: `https://hvhnapepzrtnpxwvbmat.supabase.co/auth/v1/callback`
- (처음이면 OAuth 동의 화면을 먼저 만들라고 나옵니다: 앱 이름·지원 이메일만 넣고 "외부" 선택 → 게시)

**② Supabase 대시보드** (프로젝트 hvhnapepzrtnpxwvbmat)
- Authentication → Sign In / Providers → **Google** 켜기 → ①의 클라이언트 ID·보안 비밀 붙여넣기 → Save
- Authentication → URL Configuration → Redirect URLs 에 `https://vocabridge.vercel.app/**` 추가

끝. 앱에서 Google로 계속하기 → 로그인 → "로그인됨" 카드가 보이면 성공입니다.

## 다시 켜기 (카카오·이메일)
`tutor/index.html`, `student/index.html`에서 `data-vb-auth-off hidden` 이 붙은 요소의 `hidden`을 지우고 `npm run build` 하면 됩니다. 카카오 설정은 아래 기존 안내를 따르세요.

---

# Google · 카카오 로그인 설정 (v10.2)

앱 코드는 이미 들어가 있습니다. 아래 키만 등록하면 바로 동작합니다. **앱(HTML)에는 비밀값을 넣지 않습니다.** 비밀값은 Supabase에만 저장됩니다.

## 동작 방식
1. 사용자가 **Google로 계속하기 / 카카오로 계속하기**를 누름
2. 앱이 PKCE 값(code_verifier·S256 challenge)을 만들고 `https://<ref>.supabase.co/auth/v1/authorize?provider=google|kakao&code_challenge=…`로 이동
3. Google/카카오 로그인 → Supabase 콜백(`/auth/v1/callback`) → 앱 주소로 `?code=…`와 함께 돌아옴
4. 앱이 `/auth/v1/token?grant_type=pkce`로 코드를 세션으로 바꾸고, 주소창에서 `code`를 지움
5. 처음 로그인이면 Supabase가 계정을 만들고 `profiles` 트리거가 **학생(student)** 역할로 프로필을 만듦

토큰이 주소(#access_token)에 실리지 않으며, 이 브라우저 탭에서 시작한 로그인만 받습니다. 시작 후 10분이 지나면 다시 눌러야 합니다.

## 등록해야 하는 주소 (3곳)
| 어디 | 무엇을 | 값 |
|---|---|---|
| Google Cloud Console → OAuth 클라이언트 → 승인된 리디렉션 URI | Supabase 콜백 | `https://<ref>.supabase.co/auth/v1/callback` |
| 카카오 개발자 → 카카오 로그인 → Redirect URI | Supabase 콜백 | `https://<ref>.supabase.co/auth/v1/callback` |
| Supabase → Authentication → URL Configuration → Redirect URLs | 앱 주소 | `https://<배포주소>/**` (로컬 테스트: `http://localhost:3000/**`) |

`<ref>`는 현재 앱 기본값 기준 `hvhnapepzrtnpxwvbmat`입니다. 다른 프로젝트를 쓰면 앱의 **고급 서버 설정**에서 서버 주소·키를 바꾸세요.

## Google
1. console.cloud.google.com → API 및 서비스 → **OAuth 동의 화면** 작성 (앱 이름, 지원 이메일, 범위: email·profile·openid)
2. **사용자 인증 정보 → OAuth 클라이언트 ID 만들기**, 유형 **웹 애플리케이션**
   - 승인된 JavaScript 원본: `https://<배포주소>`
   - 승인된 리디렉션 URI: `https://<ref>.supabase.co/auth/v1/callback`
3. 클라이언트 ID·보안 비밀 → Supabase → Authentication → **Sign In / Providers → Google** 켜고 입력
4. 동의 화면이 "테스트" 상태면 등록한 테스트 사용자만 로그인됩니다. 실제 운영 전 **게시(프로덕션)** 로 바꾸세요.

## 카카오
1. developers.kakao.com → 내 애플리케이션 → 앱 추가
2. **앱 설정 → 플랫폼 → Web**: 사이트 도메인 `https://<배포주소>` 등록
3. **카카오 로그인 → 활성화 ON**, Redirect URI에 `https://<ref>.supabase.co/auth/v1/callback`
4. **카카오 로그인 → 보안 → Client Secret** 생성, 활성화 상태 "사용함"
5. **동의항목**: 닉네임(profile_nickname)·프로필 사진(profile_image) 필수/선택 동의, **카카오계정(이메일)(account_email)** 은 비즈 앱 전환 후 설정 가능
   - 비즈 앱이 아니면 이메일 동의를 못 켭니다 → Supabase Kakao 설정의 **Allow users without an email** 를 켜세요. 그렇지 않으면 `KOE205` 오류가 납니다(앱이 안내 문구를 띄움).
6. **앱 키 → REST API 키**를 Client ID, 4번의 Client Secret을 Secret으로 Supabase → **Providers → Kakao**에 입력

## 선생님 계정 (v11.6: 이메일 화이트리스트 + 통합 로그인)
- 첫 화면(`/`)에는 **`Google로 계속하기`** 버튼 하나만 있습니다. 로그인을 마치면 서버 RPC `resolve_login_role()` 이 `auth.jwt() ->> 'email'` 을 `approved_tutor_emails` 와 대소문자·공백 무시(`lower(trim(...))`)로 대조해 `profiles.role` 을 `tutor` 또는 `student` 로 확정하고, 앱이 `/tutor/` · `/student/` 로 자동 이동합니다.
- 앱에는 선생님 인증 신청 UI가 없습니다. **운영자가 Supabase SQL 편집기에서 직접** 선생님 이메일을 등록합니다.

```sql
-- 선생님 허용 (이메일은 대소문자·앞뒤 공백을 무시하고 비교)
insert into public.approved_tutor_emails(email, note) values ('teacher@example.com', '홍길동 선생님');
-- 해제하면 다음 로그인(resolve_login_role) 때 profiles.role 이 student 로 돌아간다.
delete from public.approved_tutor_emails where lower(email) = 'teacher@example.com';
```

- `approved_tutor_emails` 는 RLS(정책 없음) + anon/authenticated 권한 회수로 일반 사용자가 직접 읽거나 쓸 수 없습니다.
- `become_tutor()` RPC도 화이트리스트에 있는 이메일만 `tutor` 로 승격합니다. 밖의 이메일은 `{ok:false, role:'student', error:'tutor_email_not_approved'}` 를 돌려주고 승격하지 않습니다.
- `/tutor/` 에 직접 들어와도 로그인 세션이 없으면 `/` 로, 서버가 선생님으로 확인해 주지 않으면 `/student/` 로 보냅니다(마이그레이션 `010` 필요).
- 초기 `approved_tutor_emails` 는 비어 있으므로, 위 SQL로 등록하기 전까지는 모든 계정이 학생 화면으로 이동합니다.

## 확인
- `npm run build` 후 `npm run test:oauth` : 가짜 Supabase로 PKCE 왕복·로그아웃·오류 복귀를 브라우저에서 확인 (실제 키 불필요)
  - Playwright 브라우저 경로가 다르면 `PW_CHROMIUM_PATH=/path/to/chrome npm run test:oauth`
- 실제 키 등록 후: 배포 주소에서 로그인 → 주소창에 `?code=`가 남지 않고 "로그인됨: …"이 보이면 정상

## 자주 나는 오류
| 화면 문구 / 코드 | 원인 | 해결 |
|---|---|---|
| "…로그인이 아직 서버에서 켜져 있지 않습니다" | Supabase Provider 꺼짐 | Providers에서 Google/Kakao 켜기 |
| "돌아올 주소가 등록되지 않았습니다" / KOE006 / redirect_uri_mismatch | 콜백 또는 Redirect URLs 미등록 | 위 표의 3곳 확인 (끝의 `/`, `https` 주의) |
| KOE205 / 이메일 동의 | 카카오 이메일 동의항목 없음 | 비즈 앱 + account_email 동의, 또는 Allow users without an email |
| "로그인 시간이 지났습니다" | 10분 초과 또는 다른 탭/브라우저에서 돌아옴 | 같은 탭에서 다시 시도 (카카오톡 인앱 브라우저 → 외부 브라우저 전환 시 발생 가능) |
| 소셜 로그인은 배포된 주소에서만 | `file://`로 열었음 | `https://` 배포 주소 또는 `localhost` 사용 |

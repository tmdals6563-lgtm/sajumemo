# SajuMemo M2 설정 가이드 — AI 리포트 서버를 직접 올리기

M2 코드(Cloudflare Worker 백엔드 + Supabase 스키마 + 리포트 뷰어 + 후속 질문)는 모두 저장소에 들어 있습니다.
다만 실제 열쇠(API 키)는 저장소에 없습니다. 이 문서는 **키만 발급해서 붙이면** 실제 서버가 돌아가도록
① → ④ 순서로 번호를 붙여 안내합니다. 지금 사이트는 키 없이도 `샘플 리포트 보기`로 화면 전체를 미리 볼 수 있어요.

---

## 0. 준비물 한눈에

| 단계 | 필요한 것 | 어디서 | 꼭 필요한가 |
|---|---|---|---|
| ① | Supabase 프로젝트(무료) + `service_role` 키 | supabase.com | **필수** |
| ② | LLM API 키 1개 (OpenAI / Anthropic / Gemini 중 택 1) | 각 회사 콘솔 | **필수** |
| ② | Resend API 키 + 발신 주소 | resend.com | 리포트 링크 메일 발송에 필요 |
| ③ | Cloudflare 계정(무료) | dash.cloudflare.com | **필수** (Worker 배포) |
| ④ | Lemon Squeezy 상품·variant ID + 웹훅 서명 키 | lemonsqueezy.com | 실제 판매를 켤 때 |
| ⑤ | 프론트 `.env.local`의 `VITE_API_BASE_URL` | 이 저장소 | 서버 연결 시 |

> 보안 약속: 위 키들은 **절대 git에 커밋하지 않습니다**. `.gitignore`가 `.env*`, `api/.dev.vars`, `api/wrangler.toml`을 막고 있습니다. GitHub에 올라가는 것은 이름만 적힌 예시 파일(`api/.env.example`, `api/wrangler.toml.example`)뿐입니다.

---

## ① Supabase — 표 만들고 잠그기 (5분)

1. https://supabase.com 에서 새 프로젝트를 만듭니다(리전: Seoul/Northeast Asia 권장).
2. 왼쪽 메뉴 **SQL Editor → New query** 를 열고, 저장소의
   `supabase/migrations/0001_sajumemo_m2.sql` 파일 내용을 **통째로 붙여넣고 Run** 합니다.
   - `reports`, `report_followups`, `webhook_events` 표가 생깁니다.
   - 세 표 모두 **RLS(행 수준 보안) 켜짐 + anon/authenticated 전면 차단**입니다. 정책은 `USING(false)` 하나뿐이라 브라우저에서 anon 키로는 아무것도 읽고 쓰지 못합니다.
   - `consume_followup_slot(uuid)` / `restore_followup_slot(uuid)` 함수가 생깁니다. 후속 질문 차감은 이 함수가 한 번의 UPDATE로 원자적으로 처리합니다(동시 요청에도 0 아래로 내려가지 않음).
3. 확인용 SQL(선택): 아래를 실행하면 표 3개와 RLS 켜짐, 함수 2개가 보입니다.
   ```sql
   select tablename, rowsecurity from pg_tables where schemaname = 'public';
   select proname from pg_proc where proname in ('consume_followup_slot', 'restore_followup_slot');
   ```
4. 왼쪽 메뉴 **Project Settings → API** 에서 두 값을 메모합니다.
   - `Project URL` → `SUPABASE_URL`
   - `service_role` secret → `SUPABASE_SERVICE_ROLE_KEY` (**서버 전용**, 절대 브라우저·git에 넣지 않음)

---

## ② LLM 키 1개 + Resend 키

### LLM (하나만 고르면 됩니다)
- **OpenAI**: platform.openai.com → API keys → 새 키 → `OPENAI_API_KEY`. 모델 기본값 `gpt-4.1-mini`(바꾸려면 `OPENAI_MODEL`).
- **Anthropic**: console.anthropic.com → API keys → `ANTHROPIC_API_KEY`. 모델 기본값 `claude-sonnet-4-5`(`ANTHROPIC_MODEL`).
- **Gemini**: aistudio.google.com → API key → `GEMINI_API_KEY`. 모델 기본값 `gemini-2.5-flash`(`GEMINI_MODEL`).
- 여러 키를 넣었다면 `LLM_PROVIDER`에 `openai` / `anthropic` / `gemini` 중 쓸 것을 적습니다.
- 프롬프트(한·영·일)와 근거 태그·바넘 효과 금지 규칙은 서버 코드(`api/_shared/prompts.ts`)에 고정되어 있고, 모델에는 **개인정보를 뺀 계산 결과(일간·4기둥·오행·십신·대운)만** 전달됩니다.

### Resend (리포트 고유 링크 메일)
1. resend.com 가입 → **API Keys** → 새 키 → `RESEND_API_KEY`.
2. 발신 주소: 도메인을 아직 연결하지 않았다면 기본 `onboarding@resend.dev`로 본인 이메일 테스트 발송만 가능합니다. 도메인을 연결하면 `RESEND_FROM`을 예: `SajuMemo <report@sajumemo.app>` 로 바꿉니다.

---

## ③ Cloudflare Worker — 키 넣고 배포하기 (10분)

터미널에서 저장소의 `api/` 폴더로 들어가 진행합니다. (Node 22 이상)

```bash
cd sajumemo/api

# 1) 설정 파일 만들기 (예시 복사)
cp wrangler.toml.example wrangler.toml
#    → wrangler.toml 안 [vars]에서 Lemon Squeezy variant ID 4개와 LLM_PROVIDER를 채웁니다.

# 2) 비밀 키 등록 (입력하면 화면에 안 보입니다. 파일에 적지 않습니다.)
npx wrangler secret put SUPABASE_URL
npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY
npx wrangler secret put OPENAI_API_KEY          # 또는 ANTHROPIC_API_KEY / GEMINI_API_KEY
npx wrangler secret put RESEND_API_KEY
npx wrangler secret put LEMONSQUEEZY_WEBHOOK_SECRET

# 3) 로컬에서 먼저 맛보기 (선택) — api/.env.example을 api/.dev.vars로 복사해 값 채운 뒤
npx wrangler dev

# 4) 배포
npx wrangler deploy
```

배포가 끝나면 주소가 하나 나옵니다. 예: `https://sajumemo-api.<내-서브도메인>.workers.dev`
이 주소가 ④의 `VITE_API_BASE_URL`이자 Lemon Squeezy 웹훅 주소의 앞부분입니다.

### 배포 직후 확인 (브라우저 주소창 또는 터미널)

```bash
curl https://sajumemo-api.<내-서브도메인>.workers.dev/api/health
# → {"ok":true,"service":"sajumemo-api","m2":true}

curl -i https://sajumemo-api.<내-서브도메인>.workers.dev/api/reports/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa
# → HTTP 404 {"error":"not_found",...}  (DB 연결 OK. 503 storage_not_configured면 ①·③의 URL/key 확인)
```

---

## ④ Lemon Squeezy — 결제 → 리포트 링크 자동 발송

1. Lemon Squeezy에 상품 4개(2027 신년 · 종합 · 궁합 · 올인원)를 만들고 각 **Variant ID**를 `api/wrangler.toml` `[vars]`의
   `LEMONSQUEEZY_VARIANT_ID_NEWYEAR2027 / _FULL / _COUPLE / _BUNDLE`에 적습니다. (`npx wrangler deploy`로 다시 반영)
2. Lemon Squeezy → **Settings → Webhooks → +** →
   - URL: `https://sajumemo-api.<내-서브도메인>.workers.dev/api/webhooks/lemonsqueezy`
   - Signing secret: 새로 만들어 나온 값을 `npx wrangler secret put LEMONSQUEEZY_WEBHOOK_SECRET`로 등록
   - Events: `order_created`, `order_refunded` 체크
3. 결제(또는 테스트 모드 주문)가 들어오면 서버가 자동으로:
   1. `X-Signature` HMAC-SHA256 서명 검증(타이밍 세이프 비교)
   2. `webhook_events`에 멱등키(`ls:order_created:<주문번호>`) 기록 — 같은 웹훅이 다시 와도 한 번만 처리
   3. variant → 상품 매핑, **금액·통화를 서버 가격표(`api/checkout.ts`의 `SERVER_PRICES`)와 재확인**
   4. `reports`에 `pending` 행 생성(256비트 난수 토큰은 해시로만 저장)
   5. `RESEND_FROM`으로 **고유 링크** `https://tmdals6563-lgtm.github.io/sajumemo/#/report/<토큰>` 메일 발송
4. 환불(`order_refunded`) 웹훅이 오면 해당 리포트 데이터를 즉시 삭제합니다.

> 참고: 사이트의 ‘결제 계속하기’ 버튼은 아직 M3에서 연결할 예정입니다(지금은 Coming soon). 그때까지는 Lemon Squeezy 대시보드의 테스트 주문·수동 결제 링크로 위 흐름을 확인할 수 있습니다. 결제 링크는 서버의 `/api/checkout`(M3)이 만들도록 되어 있습니다.

---

## ⑤ 프론트엔드를 서버에 연결하기

1. 저장소 루트에서 `.env.example`을 `.env.local`로 복사하고 한 줄만 채웁니다.
   ```bash
   VITE_API_BASE_URL=https://sajumemo-api.<내-서브도메인>.workers.dev
   ```
2. 빌드하면 CSP가 자동으로 좁게 열립니다(그 외 도메인은 여전히 차단).
   ```bash
   npm run build
   grep -o "connect-src[^;]*" dist/index.html
   # → connect-src 'self' https://sajumemo-api.<내-서브도메인>.workers.dev
   ```
   (`VITE_API_BASE_URL`이 비어 있으면 예전처럼 `connect-src 'none'`으로 100% 기기 내 계산 상태가 유지됩니다.)
3. 배포: `npm run deploy` (`gh-pages` 직접 푸시, GitHub Actions 미사용).
4. 확인: 메일 링크를 열면 `#/report/<토큰>` 화면이 뜹니다.
   - 리포트가 아직 없으면("아직 리포트를 만들지 않았어요") 그 기기에서 사주를 먼저 계산한 상태면 `이 사주로 리포트 만들기` 버튼이 보입니다 → `POST /api/reports`로 생성.
   - 생성이 끝나면 리포트 뷰어와 후속 질문 패널(남은 횟수 `3 / 3` 등)이 나타납니다.
   - 후속 질문은 서버에서 원자적으로 1회씩 차감하고, LLM이 실패하면 슬롯을 되돌려줍니다.

---

## ⑥ 서버 동작을 눈으로 확인하는 순서 (선택)

1. `GET /api/health` → 200
2. Lemon Squeezy 테스트 주문 → 메일 도착 → 링크 열기 → 사주 계산 후 `이 사주로 리포트 만들기` → 리포트 표시
3. 후속 질문 1개 → 답변 카드 + 남은 횟수 감소 확인
4. 같은 메일 링크를 새로고침 → 이어서 열람(토큰 해시로 조회)
5. `내 데이터 삭제` → 확인 → 다시 링크를 열면 404

---

## ⑦ 자주 나는 오류와 해결

| 증상 | 원인 | 해결 |
|---|---|---|
| `503 storage_not_configured` | Worker에 Supabase URL/키가 없음 | `npx wrangler secret put SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` 후 재배포 |
| `503 llm_not_configured` | LLM 키가 없음 | ②에서 고른 키를 secret으로 등록 |
| 브라우저 콘솔에 CORS 오류 | 사이트 주소가 `ALLOWED_ORIGINS`와 다름 | `api/wrangler.toml` `[vars]`의 `ALLOWED_ORIGINS`에 실제 origin 추가(쉼표 구분) 후 재배포 |
| `422 amount_mismatch` | 상품 가격·통화가 서버 가격표와 다름 | Lemon Squeezy 상품 가격을 사이트 가격(5,900/9,900/7,900/12,900원 · $4.99/$9.99/$7.99/$12.99)과 맞춤 |
| `422 unknown_variant` | variant ID 매핑 누락 | `LEMONSQUEEZY_VARIANT_ID_*` 채우고 재배포 |
| 메일이 안 옴 | Resend 도메인 미인증 또는 `RESEND_FROM` 문제 | 테스트는 `onboarding@resend.dev`로 본인 메일만 발송 가능. 도메인 인증 후 `RESEND_FROM` 변경. 메일 실패 시 서버가 리포트 행을 지우고 웹훅을 502로 돌려주어 Lemon Squeezy가 재시도합니다 |
| 링크 열면 `410 expired` | 보관 기간(기본 30일) 지남 | `REPORT_TTL_DAYS`로 조정(1~365) |
| `429 rate_limited` | 짧은 시간에 요청 과다 | 잠시 후 재시도(후속 질문은 토큰당 분당 10회 제한) |
| `503 webhook_not_configured` | 웹훅 서명 키 없음 | `npx wrangler secret put LEMONSQUEEZY_WEBHOOK_SECRET` |

---

## ⑧ 보안 체크리스트 (키를 넣은 뒤 한 번만 확인)

- [ ] `service_role` 키는 Cloudflare Secret에만 있고 저장소·브라우저 번들(`dist/`)에 없다.
- [ ] Supabase SQL Editor에서 `select * from public.reports;`를 **anon 키(브라우저)**로는 못 읽는다(RLS 차단).
- [ ] `dist/index.html`의 CSP가 `connect-src 'self' https://<worker>` 또는 `connect-src 'none'`이다.
- [ ] git에 `.env.local`, `api/.dev.vars`, `api/wrangler.toml`이 올라가지 않았다(`git status`).
- [ ] `reports.chart_snapshot`에 이름·이메일·생년월일 원문이 없다(스냅샷은 계산 결과만).
- [ ] `GET /api/reports/:token` 응답에 `access_token_hash`나 `provider_order_id`가 없다.

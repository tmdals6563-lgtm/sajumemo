# SajuMemo — Security & Privacy Architecture

Status: **M1 shipped · M2 code complete (sample preview live; server keys pending)** · Last updated: 2026-12-27
Scope: the public web app (`tmdals6563-lgtm/sajumemo`), its build configuration, and the M2/M3 server surface.

> **M2 implementation map (2026-12-27)** — Worker router `api/worker.ts`, report handlers `api/reports.ts`, Lemon Squeezy webhook `api/webhooks/lemonsqueezy.ts`, shared gates in `api/_shared/` (sanitized payload, prompts, LLM adapters, Supabase store, Resend, rate limit, token hashing), SQL in `supabase/migrations/0001_sajumemo_m2.sql`, viewer in `src/pages/ReportPage.tsx`. Setup steps: [`docs/M2_SETUP_GUIDE.md`](M2_SETUP_GUIDE.md).

---

## 1. What M1 is, and what it deliberately is not

| | M1 (shipped) | M2 (planned) | M3 (planned) |
|---|---|---|---|
| Chart calculation | Browser only (manseryeok engine) | same | same |
| Network requests from the page | **None** (`connect-src 'none'`) | `POST /api/reports` only | + `/api/checkout`, `/api/entitlements` |
| Accounts / login | None | optional email for report delivery | same |
| Payments | **None** (preview + "Coming soon" modal) | none | Polar / Lemon Squeezy hosted checkout |
| Server secrets in repo | **0** | 0 (env only) | 0 (env only) |

The M1 static bundle contains no API keys, no tokens and no analytics. `api/` holds compile-only
TypeScript stubs (no runtime, never bundled) so the M2/M3 contracts are fixed in code from day one.

---

## 2. Threat model (what we defend against)

| Threat | M1 posture | M2/M3 control |
|---|---|---|
| **Client-side paywall bypass** — user edits JS or opens `?paid=true` | No paywall exists in M1; deep sections are decorative previews, not hidden content | Paid content is only generated server-side and returned after a server-verified entitlement. Query params are never read as proof. |
| **Fake payment webhook** — attacker POSTs a forged "paid" event | n/a | HMAC-SHA256 signature with a server-only secret, constant-time compare, 5-minute replay window, amount/currency re-check against the server price table (`api/webhooks/polar.ts`). |
| **Duplicate / replayed webhook** | n/a | Handler is idempotent: order transitions are guarded by status checks (`pending → paid` only). |
| **Personal data leaking to an AI provider** | Nothing leaves the device | `buildSanitizedChartPayload()` (`src/engine/payload.ts`) builds the only allowed input; the server re-validates it with an exact-key allow-list (`api/_shared/sanitized.ts`) and rejects any extra field. |
| **Raw birth data in shared images** | Energy card draws only derived chart facts (no date, time, place) | same |
| **Stored XSS** | React auto-escaping everywhere; no `dangerouslySetInnerHTML`, no `innerHTML`; strict CSP (`script-src 'self'`) | same + server templates escaped |
| **Third-party script / supply-chain exfiltration** | No third-party scripts, fonts, pixels or CDNs; CSP blocks them; npm deps pinned by lockfile | keep CSP allow-list minimal; SRI for any added script |
| **Accidental network calls** | CSP `connect-src 'none'` makes fetch/XHR/WebSocket/beacon fail | widen to the exact API origin only |
| **Device-level leftovers** | Only `sajumemo:lang` and `sajumemo:theme` in localStorage; chart stays in memory; "Delete data on this device" button | keep list audited |
| **Secret leakage through git** | `.gitignore` covers env files; no secrets exist; scan before each push | secrets only in the host's secret store |

Out of scope for M1: account takeover, payment fraud tooling (provider-hosted checkout handles card data — SajuMemo never sees PAN/CVC).

---

## 3. The five principles → where they live

### 3.1 No client-side unlock (server-authoritative entitlement)
- M1 has **no** paid unlock logic in the client. Pricing CTAs open a preview modal that ends in
  `Coming soon — Payment integration in progress`. There is no `isPaid` flag, no hidden DOM, no
  `?paid=true` handling anywhere in `src/`.
- The future flow (fixed in `api/`):
  1. `POST /api/checkout` → server looks up the price from `SERVER_PRICES`, creates `orders(status='pending')`, returns provider `checkoutUrl`. The client sends only `productId`, `locale`, `idempotencyKey`.
  2. Provider webhook → `api/webhooks/polar.ts` verifies HMAC, re-checks amount/currency, flips order to `paid`, creates `entitlements(status='active', quota=1)`.
  3. `POST /api/reports` → requires an entitlement token; server checks entitlement row and quota → generates → marks `used`.
  4. `GET /api/entitlements` → returns status from the DB row only.
- Never: trusting `?paid=`, `?success=`, localStorage flags, client-computed prices, or client-triggered report "generation complete" events.

### 3.2 Data minimisation — `buildSanitizedChartPayload`
`src/engine/payload.ts` is the single serialiser allowed to produce server-bound data. It emits
**only** the calculated chart:

```json
{
  "schemaVersion": "sajumemo.chart.v1",
  "hasHour": true,
  "calendarUsed": "solar",
  "dayMaster": { "ko": "경", "hanja": "庚", "roman": "Gyeong", "element": "metal", "yinYang": "yang" },
  "pillars": [
    { "key": "year", "stem": "정", "branch": "축", "stemElement": "fire", "branchElement": "earth", "stemTenGod": "jeonggwan", "branchTenGod": "jeongin" },
    { "key": "month", "stem": "계", "branch": "축", "stemElement": "water", "branchElement": "earth", "stemTenGod": "sanggwan", "branchTenGod": "jeongin" },
    { "key": "day", "stem": "경", "branch": "오", "stemElement": "metal", "branchElement": "fire", "stemTenGod": null, "branchTenGod": "pyeongwan" },
    { "key": "hour", "stem": "신", "branch": "사", "stemElement": "metal", "branchElement": "fire", "stemTenGod": "geopjae", "branchTenGod": "jeonggwan" }
  ],
  "elements": { "counts": { "wood": 0, "fire": 3, "earth": 2, "metal": 2, "water": 1 }, "total": 8 },
  "tenGods": [ { "key": "jeonggwan", "count": 2 }, { "key": "jeongin", "count": 2 }, { "key": "geopjae", "count": 1 }, { "key": "sanggwan", "count": 1 }, { "key": "pyeongwan", "count": 1 } ],
  "luck": { "direction": "forward", "startAgeMonths": 48, "cycles": ["갑인", "을묘", "병진"] },
  "boundaryUncertain": false
}
```

Excluded by construction and enforced by tests (`src/engine/__tests__/chart.test.ts`):
nickname, email, raw birth date (`1998`, `1998-01-23`), birth time (`10:30`), birth city
(`서울`, `Seoul`), longitude, and any device/session identifier.

Server-side, `assertSanitizedChartPayload()` (`api/_shared/sanitized.ts`) re-validates the exact
key set (top level, `dayMaster`, each pillar, `elements`, `tenGods`, `luck`) and rejects unknown
fields with `422 payload_rejected`. This keeps the guarantee even if a future client is buggy or
tampered with.

### 3.3 Input validation, escaping, zero secrets
- All form inputs are constrained: nickname `maxLength=20` and trimmed/sliced to 20 chars before
  use; dates via `<select>` limited to 1900–2026 (lunar day ≤ 30); hour 0–23; minute 0–59;
  city from a fixed allow-list (`src/engine/cities.ts`); gender `male|female`.
- `validateInput()` in `src/engine/chart.ts` re-checks every field and the library throws typed
  `InvalidDateError` / `OutOfRangeError`, mapped to friendly `ChartError` codes. No user text is
  ever concatenated into HTML, URLs or code.
- React renders all dynamic text as text nodes; there is **no** `dangerouslySetInnerHTML`,
  `innerHTML`, `eval`, or `new Function` in `src/` (grep-verifiable).
- No secrets: `api/` only references environment-variable **names**. `docs/`, `src/` and the
  built bundle contain no keys. The public repo gets a secret scan before each push.

### 3.4 Strict Content-Security-Policy
Injected at build time into `dist/index.html` (`vite.config.ts` → `PRODUCTION_CSP`):

```
default-src 'self';
script-src 'self';
style-src 'self' 'unsafe-inline';
img-src 'self' data: blob:;
font-src 'self';
connect-src 'none';
media-src 'none';
object-src 'none';
frame-src 'none';
worker-src 'self';
manifest-src 'self';
base-uri 'self';
form-action 'none'
```

Notes:
- `connect-src 'none'` is the strongest statement that M1 is on-device: even a mistaken `fetch()`
  is blocked by the browser. M2 changes this to `connect-src 'self' https://<report-api-host>`.
- `style-src 'unsafe-inline'` is required for React `style` attributes (bar widths). No inline
  `<script>` is allowed. `img-src blob: data:` is needed for the downloaded energy-card PNG.
- `frame-ancestors` is omitted because browsers ignore it inside `<meta>`.
- No external fonts/CDNs: system serif/sans stacks only.
- `referrer` is `no-referrer`; no cookies are set; no analytics.

### 3.5 Transparency in the UI
- Input form: "M1: your birth details are never sent to a server — everything is calculated on this device." / "M1: 생년월일시는 서버로 전송되지 않고 기기에서만 계산됩니다."
- Result page: "Calculated with True Solar Time & 24 Solar Terms" + an expandable "How this was calculated" panel showing True Solar Time correction, equation of time, clock basis (Korean legal clock incl. DST vs city time zone), solar↔lunar dates, and any solar-term boundary note.
- After the energy card: "Everything on this page was calculated on your device. Your birth details were not sent anywhere."
- Footer: "Delete data on this device" wipes `sajumemo:*` localStorage, sessionStorage and the in-memory chart, then shows a toast. Contact address is shown as a **placeholder** (`hello@sajumemo.app` — not yet open).
- Refund consent checkbox appears before the payment button: "I understand that once generation starts, change-of-mind refunds are not available." (see `Refund Policy`).

### 3.6 localStorage policy
| Key | Value | Personal? | When written |
|---|---|---|---|
| `sajumemo:lang` | `ko` \| `en` | No | language toggle |
| `sajumemo:theme` | `light` \| `dark` | No | theme toggle |

Nothing else is written. `sessionStorage` is never used to persist chart data. The chart lives in a
React state variable only and disappears on refresh/close.

---

## 4. M3 payment flow (Polar / Lemon Squeezy) — sequence

```
Browser                 SajuMemo API                 Provider (Polar / LS)        DB
  │ POST /api/checkout    │                               │                       │
  │ {productId,locale,idempotencyKey}                    │                       │
  ├───────────────────────▶│ price = SERVER_PRICES[id]     │                       │
  │                        ├───────────────────────────────┼──────────────────────▶│ insert order(pending)
  │                        │ create checkout(API key, metadata.orderId)            │
  │                        ├──────────────────────────────▶│                       │
  │ ◀─── checkoutUrl ──────┤                               │                       │
  ├── hosted checkout page (card data stays with the provider) ──▶│               │
  │                        │ ◀── POST webhook (HMAC signed) ┤                      │
  │                        │ verify HMAC · replay window · amount/currency          │
  │                        ├───────────────────────────────┼── order=paid, entitlement(active) ▶│
  │ ◀── redirect with orderId only (no trust) ────────────┤                       │
  │ GET /api/entitlements?orderId=… + token               │                       │
  ├───────────────────────▶│ read entitlement row          │                       │
```

Webhook verification (`api/webhooks/polar.ts`):
- Header format `t=<unix>,v1=<hex>`; signed payload is `` `${t}.${rawBody}` ``; HMAC-SHA256 with
  `POLAR_WEBHOOK_SECRET`; constant-time compare; reject if `|now − t| > 300s`.
- Body must be the **raw** request bytes (no JSON re-serialisation before verifying).
- Lemon Squeezy uses `X-Signature` = HMAC-SHA256(rawBody) with `LEMON_SQUEEZY_WEBHOOK_SECRET`;
  same handler shape, same idempotency rules.
- Amount and currency are checked against `SERVER_PRICES` before marking paid.
- Webhook failures return non-2xx so the provider retries; success is idempotent.

Suggested database (Postgres / Supabase, service-role key server-only):

```sql
create table orders (
  id uuid primary key,
  product_id text not null check (product_id in ('newyear2027','full','couple','bundle')),
  provider text not null check (provider in ('polar','lemonsqueezy')),
  provider_checkout_id text,
  provider_order_id text unique,
  status text not null default 'pending' check (status in ('pending','paid','refunded','failed')),
  amount_cents integer not null,
  currency text not null check (currency in ('USD','KRW')),
  idempotency_key text unique,
  created_at timestamptz not null default now(),
  paid_at timestamptz
);

create table entitlements (
  order_id uuid primary key references orders(id),
  product_id text not null,
  status text not null default 'active' check (status in ('active','used','revoked')),
  generation_quota integer not null default 1,
  generations_used integer not null default 0,
  created_at timestamptz not null default now()
);

create table reports (
  id uuid primary key,
  order_id uuid not null references orders(id),
  product_id text not null,
  chart_payload jsonb not null,          -- sanitized payload only
  content jsonb not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz                 -- deletion schedule (default 30 days)
);
```

Access token design: a short-lived (e.g. 24h) opaque token stored hashed, or a signed JWT with
`{ orderId, productId, exp }` (HS256/EdDSA, key in env). The token grants *report generation for
that order only*; it is never derived from anything the client can set.

---

## 5. M2 AI report — data contract

Allowed input: the `SanitizedChartPayload` above **plus** the product id, locale and the user's
own questions (length-limited ≤ 300 chars each, treated as plain text). Not allowed: nickname,
email, raw birth date/time, city, IP-derived location, device ids.

Prompt-handling rules:
- System prompt is fixed and server-side; user questions are inserted only as JSON values, never
  concatenated into instruction text.
- Output is requested as JSON matching a schema; the server validates it before storing/serving.
- Providers must be configured with zero data retention / no training where available.
- Request logs: status + latency + orderId only; no body logging.

---

## 6. CSP evolution by phase

| Phase | Change |
|---|---|
| M1 | `connect-src 'none'` |
| M2 | `connect-src 'self' https://<report-api-host>`; server must send its own CSP and CORS allow-list for `https://tmdals6563-lgtm.github.io` only |
| M3 | same; provider checkout is a full-page navigation (no frame, `frame-src 'none'`) |

---

## 7. Release checklist (run for every deploy)

1. `npm test` — 45 engine tests + API stub tests pass (includes the privacy contract test).
2. `npm run typecheck` — app + `api/` stubs clean.
3. `npm run build` — inspect `dist/index.html` for the CSP meta; grep `dist/assets/*.js` for
   `dangerouslySetInnerHTML|eval(|new Function|secret|apiKey|http://|https://` (only doc/site URLs allowed).
4. Secret scan (`gitleaks`-style regex for `sk-`, `polar_`, `ls_`, `service_role`, `BEGIN PRIVATE KEY`): 0 hits.
5. Local preview: console errors 0, page errors 0, no non-GitHub-Pages network requests.
6. Push `main` + `gh-pages` (GitHub Actions workflows are intentionally NOT used because of the account's Actions billing limit; deploy is a local build pushed by `gh-pages`).
7. Verify the live URL with Playwright at 390×844 (light/dark, ko/en) and 1280×720.

---

## 8. Incident & disclosure

- Report a vulnerability to the contact placeholder `hello@sajumemo.app` (not yet open in M1; it will be activated before paid features launch).
- If a secret is ever committed accidentally: rotate it at the provider first, then purge the commit/history, then redeploy.

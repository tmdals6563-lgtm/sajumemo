# SajuMemo · 사주메모

**Your Four Pillars, read like a field note.** A Korean / English / Japanese Saju (四柱 · 四柱推命) web app for self-reflection and entertainment — free on-device chart, shareable energy card, traditional oracles and sample readings, run as a free + ads service with optional reader support and affiliate slots.

- Live: https://tmdals6563-lgtm.github.io/sajumemo/
- Stack: React 19 + Vite + TypeScript, static site on GitHub Pages (hash routing — no 404 on refresh)
- M1 scope: **100% on-device calculation.** No server, no accounts, no cookies, no analytics, no payment. Free + ads model: ad slots and the support card stay off (hidden markers / disabled button) until IDs are set at build time; the affiliate card shows by default with the public Coupang Partners link (no request until clicked, `VITE_AFFILIATE_URL=off` to hide).

## What M1 does

- **20-second form** — nickname (optional), solar/lunar + leap month, birth date, birth city (50 cities: Korea + worldwide with IANA time zones, DST and longitude), birth time (or “I don’t know my time” → honest 3-pillar chart), gender (used only for luck-cycle direction).
- **Exact manseryeok engine** — [`@fullstackfamily/manseryeok`](https://www.npmjs.com/package/@fullstackfamily/manseryeok) v1.3.0 (KASI lunar data 1391–2050, minute-level solar-term entry times, Korean historical legal clock, equation of time). AI is not used for any calculation.
  - True Solar Time = longitude correction + equation of time (`equationOfTime: true`).
  - Korea uses the historical legal clock (`korea-legal`: 1954–61 UTC+8:30, DST 1948–51 / 1955–60 / 1987–88).
  - Overseas uses the city’s IANA offset for the birth date (DST-aware) + city longitude.
- **Free teaser** — four pillars with ten gods, Day Master portrait (10 stems × ko/en/ja), five-element balance, ten gods summary, day-pillar character (60 pillars × ko/en/ja), luck cycle (direction, start age by the 3-days-equals-1-year rule, first three cycles), and a “How this was calculated” disclosure.
- **Energy card** — canvas → PNG download at 1:1 (1080×1080) or 9:16 (1080×1920). The card contains only derived chart facts (day master, elements, keywords, optional nickname) — **never the birth date**.
- **Free + ads model (no checkout)** — the old price grid, checkout modal and locked previews are gone. The result page shows a “deep reading — coming soon” preview (sample wording only, live AI reading honestly marked as not connected yet), four reading types that open the sample report directly, an “about the ads” note, and a **Buy Me a Coffee / Ko-fi** support card. Ad slots (`AdSlot`: `result`, `oracle`, `report-mid`, `report-bottom`) render hidden `data-ad-slot` markers until `VITE_ADSENSE_CLIENT` + slot ids are built in; the affiliate card (`AffiliateSlot`) shows the default Coupang Partners link (`VITE_AFFILIATE_URL` overrides, `off` hides) with the mandatory disclosure in ko / en / ja. See [`docs/AD_SETUP_GUIDE.md`](docs/AD_SETUP_GUIDE.md) and [`docs/MONETIZATION_GUIDE.md`](docs/MONETIZATION_GUIDE.md).
- **Legal (ko/en/ja)** — Terms of Service, Privacy Policy, Refund Policy, Entertainment Disclaimer + a “Delete data on this device” button.
- **Language & theme** — KO/EN/JA three-way toggle (한 · EN · 日 on phones, full names on desktop; browser language detection `ko*` → ko, `ja*` → ja, otherwise en; stored choice wins), light (hanji ivory + charcoal) and dark (deep slate) themes.
- **Korean visual accents (subtle)** — CSS-only hanji paper grain (data-URI noise, no external requests), double-line window-frame (창살/문틀) rules, small cinnabar seal (낙관 “命”) stamps, and the five muted obang colours for the element bars (쑥빛·주홍·황토·먹빛·쪽빛). Japanese copy uses standard 四柱推命 terms (命式, 日干, 通変星, 大運, 二十四節気, 真太陽時) and a local Japanese font stack with no web-font requests.

## What M2 adds (AI report backend · report viewer · sample preview)

- **Sample report preview (works today, no keys, no network)** — every reading card on the result page offers **“샘플 리포트 보기 / View sample report / サンプルレポートを見る”**. It opens the real M2 report viewer (`#/report/sample/<product>`) built on-device from the chart you just calculated (or the default `庚午` sample) in ko / en / ja:
  - 4 product section sets (`newyear2027` 7 sections, `full` 5, `couple` 3 with a partner sample chart, `bundle` 12), `[일간] [오행] [십신] [대운]` evidence badges, core summary, strengths / cautions, keywords, chart strip.
  - **Follow-up panel** — counter `3 / 3` (bundle `4 / 4`, couple `2 / 2`, newyear `1 / 1`), question input (≤ 300 chars), chart-specific sample answers, ends at `0`.
  - **Copy unique link**, **Print / Save as PDF** (print CSS hides site chrome), **Delete my data** with a confirmation step, all under a clear `샘플 미리보기 · Sample` banner. Mid/bottom ad slot markers sit between report sections and before the disclaimer.
- **Live report viewer** (`#/report/<token>`) — reads `VITE_API_BASE_URL/api/reports/<token>`; while no API base is built in it shows an honest “server not connected” panel. With an API it: shows `pending` → “이 사주로 리포트 만들기” (`POST /api/reports`), renders the stored report, answers follow-ups (`POST /api/reports/:token/followups`), and deletes (`DELETE /api/reports/:token`). CSP automatically widens `connect-src` only to the configured API origin.
- **Cloudflare Worker backend (`api/`)** — plain fetch router (`api/worker.ts`) with strict input validation; `POST /api/reports`, `GET/DELETE /api/reports/:token`, `POST /api/reports/:token/followups`, `POST /api/webhooks/lemonsqueezy`, `GET /api/health`.
  - LLM adapters for OpenAI / Anthropic / Gemini (keys only from Worker secrets) with fixed ko/en/ja system prompts: no Barnum statements, evidence tags required, no AI tone; only the validated sanitized chart payload reaches the prompt.
  - Report JSON is validated before storage (`api/_shared/reportContent.ts`): exact section ids per product, evidence tags on every claim, length limits.
  - Resend adapter emails the unique report link after payment; the buyer email is used once and never stored.
  - Lemon Squeezy webhook: HMAC-SHA256 timing-safe signature, `webhook_events` idempotency key, variant → product map, amount/currency re-check against `SERVER_PRICES`, refund → delete.
  - Follow-ups: rate limits + atomic slot decrement RPC + slot restore on LLM failure.
- **Supabase schema (`supabase/migrations/0001_sajumemo_m2.sql`)** — `reports` (hashed access token, sanitized chart snapshot only, report_json, status, followup_remaining/total, expires_at, deleted_at), `report_followups`, `webhook_events`; RLS enabled with deny-all policies for anon/authenticated; service_role only; `consume_followup_slot` / `restore_followup_slot` / `purge_expired_reports`.
- **Setup guide** — [`docs/M2_SETUP_GUIDE.md`](docs/M2_SETUP_GUIDE.md): ① Supabase SQL ② LLM + Resend keys ③ Cloudflare Worker secrets & deploy ④ Lemon Squeezy webhook ⑤ frontend `VITE_API_BASE_URL` ⑥ verification ⑦ troubleshooting ⑧ security checklist. Examples: `api/.env.example`, `api/wrangler.toml.example`, root `.env.example`.

## Security snapshot

- Strict CSP in production (`connect-src 'none'` while no API is configured; `connect-src 'self' https://<api-origin>` once `VITE_API_BASE_URL` is built in), no third-party scripts or fonts.
- No `dangerouslySetInnerHTML` / `eval`; all inputs length-limited and validated.
- `buildSanitizedChartPayload()` is the only serialiser for future server-bound data — excludes nickname, email, raw birth date/time, city; tested.
- `localStorage` holds only `sajumemo:lang` and `sajumemo:theme`.
- Full threat model, M2 AI report contract and M3 Polar/Lemon Squeezy payment flow (HMAC webhook, server-side entitlement, DB schema): [`docs/SECURITY_ARCHITECTURE.md`](docs/SECURITY_ARCHITECTURE.md).
- `api/` now holds the M2 Worker implementation plus the M1 contract stubs (`checkout.ts`, `entitlements.ts`, `webhooks/polar.ts`); no secrets exist in the repository.

## Develop

```bash
# Node 22+ (this workspace: /workspace/.tools/node/bin)
npm install
npm run dev        # http://localhost:5173/sajumemo/
npm test           # vitest — engine + API stub tests
npm run typecheck  # app + api stubs
npm run build      # tsc + vite build → dist/
npm run preview    # serve dist at http://localhost:4173/sajumemo/
```

## Deploy

GitHub Actions is intentionally not used (Actions billing limit on this account). Deploy is a local build pushed to the `gh-pages` branch:

```bash
npm run deploy     # build + gh-pages -d dist --dotfiles
```

Then Pages serves `https://tmdals6563-lgtm.github.io/sajumemo/` from `gh-pages`.

## QA scripts (Playwright + Pillow)

```bash
# 214-check functional/visual pass against a built dist (ko/en/ja, 390×844 light/dark, 1280×720, 360px)
# M1 159 + M2 sample report viewer (ko/en/ja, follow-ups 3→2→1→0, copy link, delete confirm, print CSS, offline live-link notice)
LD_LIBRARY_PATH=/workspace/.tools/sysroot/usr/lib/x86_64-linux-gnu \
  python3 scripts/verify_site.py --url https://tmdals6563-lgtm.github.io/sajumemo/ --tag live

# three review sheets: KO/EN mobile stacks + the downloaded energy card
python3 scripts/make_deliverables.py --url https://tmdals6563-lgtm.github.io/sajumemo/
```

Boundary cases covered by the suite: entry-minute flip at 입춘 (2000-02-04 21:40 KST), unknown time (3 pillars, noon rule),
Korean 1988 DST, New York EDT offset + True Solar Time, lunar/leap-month input, impossible dates, luck-cycle direction/start age.

## Project layout

```
src/
  engine/            calculation (no React): chart.ts, core.ts (ten gods), tz.ts, cities.ts, payload.ts, shareCard.ts
  engine/__tests__/  vitest: boundary, DST, lunar, unknown time, ten gods, luck cycle, privacy contract
  content/           dayMasters (10), dayPillars (60), elements, tenGods, products, legal (4 × ko/en/ja), terms
  i18n/              UI copy (ko/en/ja) + langFromTag()
  components/        BirthForm, PillarGrid, ElementBars, TenGodsList, EnergyCard, DeepPreview, ReadingSection, AdSlot, SupportCard, AffiliateSlot, ReportViewer, FollowupPanel, EvidenceBadge, …
  ads/               ads.ts (AdSense env config), csp.ts (production CSP builder), current.ts
  monetization/      monetization.ts (donate + affiliate env config), current.ts
  report/            schema.ts (shared report contract), sampleReports.ts (on-device ko/en/ja sample), api.ts (live client)
  pages/             HomePage, ResultPage, LegalPage, ReportPage (#/report/sample/:product, #/report/:token)
  state/             AppContext (language, theme, in-memory chart, toast, device wipe)
  styles/            global.css (design tokens, light/dark)
api/                 M2 Cloudflare Worker: worker.ts (router), reports.ts (handlers), webhooks/lemonsqueezy.ts,
                     _shared/ (env, http, token, rateLimit, prompts, reportContent, llm, email, store, memoryStore),
                     plus M3 stubs: checkout, entitlements, webhooks/polar, _shared/sanitized, _shared/types
supabase/migrations/ 0001_sajumemo_m2.sql — tables, deny-by-default RLS, atomic follow-up RPCs
docs/                SECURITY_ARCHITECTURE.md, M2_SETUP_GUIDE.md
public/              favicon.svg, robots.txt
```

## Roadmap

- **M2 (code complete)** — AI report API, Supabase storage, follow-ups, Lemon Squeezy webhook + Resend delivery, report viewer and sample preview. Remaining: add the API keys and deploy the Worker (`docs/M2_SETUP_GUIDE.md`), then set `VITE_API_BASE_URL` and rebuild.
- **M3** — hosted checkout button (`POST /api/checkout`) → Lemon Squeezy/Polar checkout URL, server-checked entitlement, refunds per policy.

## Notes

- Deployment: `main` holds the source, `gh-pages` holds the built site (`npm run deploy`). Pages must serve from the `gh-pages` branch at `/`.
- Contact `hello@sajumemo.app` is a **placeholder** address, not yet open (shown as such in the footer and legal pages).
- Content is for self-reflection and entertainment — not medical, legal, financial or fortune-telling advice (see the in-app Disclaimer).

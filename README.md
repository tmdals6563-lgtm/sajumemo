# SajuMemo · 사주메모

**Your Four Pillars, read like a field note.** A Korean / English / Japanese Saju (四柱 · 四柱推命) web app for self-reflection and entertainment — free on-device chart, shareable energy card, and previews of paid readings.

- Live: https://tmdals6563-lgtm.github.io/sajumemo/
- Stack: React 19 + Vite + TypeScript, static site on GitHub Pages (hash routing — no 404 on refresh)
- M1 scope: **100% on-device calculation.** No server, no accounts, no cookies, no analytics, no payment.

## What M1 does

- **20-second form** — nickname (optional), solar/lunar + leap month, birth date, birth city (50 cities: Korea + worldwide with IANA time zones, DST and longitude), birth time (or “I don’t know my time” → honest 3-pillar chart), gender (used only for luck-cycle direction).
- **Exact manseryeok engine** — [`@fullstackfamily/manseryeok`](https://www.npmjs.com/package/@fullstackfamily/manseryeok) v1.3.0 (KASI lunar data 1391–2050, minute-level solar-term entry times, Korean historical legal clock, equation of time). AI is not used for any calculation.
  - True Solar Time = longitude correction + equation of time (`equationOfTime: true`).
  - Korea uses the historical legal clock (`korea-legal`: 1954–61 UTC+8:30, DST 1948–51 / 1955–60 / 1987–88).
  - Overseas uses the city’s IANA offset for the birth date (DST-aware) + city longitude.
- **Free teaser** — four pillars with ten gods, Day Master portrait (10 stems × ko/en/ja), five-element balance, ten gods summary, day-pillar character (60 pillars × ko/en/ja), luck cycle (direction, start age by the 3-days-equals-1-year rule, first three cycles), and a “How this was calculated” disclosure.
- **Energy card** — canvas → PNG download at 1:1 (1080×1080) or 9:16 (1080×1920). The card contains only derived chart facts (day master, elements, keywords, optional nickname) — **never the birth date**.
- **Paid product previews (no checkout in M1)** — 2027 New Year Reading $4.99 / 5,900원 / ¥680, Full Saju Report $9.99 / 9,900원 / ¥1,480, Couple Compatibility $7.99 / 7,900원 / ¥1,180, All-in-one Bundle $12.99 / 12,900원 / ¥1,980 (JPY is the reference price for Japanese visitors). Blurred deep-report previews feed a checkout-preview modal with the “no change-of-mind refund once generation starts” consent checkbox; the payment button ends at **“Coming soon — Payment integration in progress.”**
- **Legal (ko/en/ja)** — Terms of Service, Privacy Policy, Refund Policy, Entertainment Disclaimer + a “Delete data on this device” button.
- **Language & theme** — KO/EN/JA three-way toggle (한 · EN · 日 on phones, full names on desktop; browser language detection `ko*` → ko, `ja*` → ja, otherwise en; stored choice wins), light (hanji ivory + charcoal) and dark (deep slate) themes.
- **Korean visual accents (subtle)** — CSS-only hanji paper grain (data-URI noise, no external requests), double-line window-frame (창살/문틀) rules, small cinnabar seal (낙관 “命”) stamps, and the five muted obang colours for the element bars (쑥빛·주홍·황토·먹빛·쪽빛). Japanese copy uses standard 四柱推命 terms (命式, 日干, 通変星, 大運, 二十四節気, 真太陽時) and a local Japanese font stack with no web-font requests.

## Security snapshot

- Strict CSP in production (`connect-src 'none'`, `script-src 'self'`), no third-party scripts or fonts.
- No `dangerouslySetInnerHTML` / `eval`; all inputs length-limited and validated.
- `buildSanitizedChartPayload()` is the only serialiser for future server-bound data — excludes nickname, email, raw birth date/time, city; tested.
- `localStorage` holds only `sajumemo:lang` and `sajumemo:theme`.
- Full threat model, M2 AI report contract and M3 Polar/Lemon Squeezy payment flow (HMAC webhook, server-side entitlement, DB schema): [`docs/SECURITY_ARCHITECTURE.md`](docs/SECURITY_ARCHITECTURE.md).
- `api/` contains compile-only TypeScript stubs (no runtime, no secrets) with the same contracts and a payload allow-list validator.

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
# 159-check functional/visual pass against a built dist (ko/en/ja, 390×844 light/dark, 1280×720, 360px)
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
  components/        BirthForm, PillarGrid, ElementBars, TenGodsList, EnergyCard, LockedPreview, PricingSection, CheckoutModal, …
  pages/             HomePage, ResultPage, LegalPage
  state/             AppContext (language, theme, in-memory chart, toast, device wipe)
  styles/            global.css (design tokens, light/dark)
api/                 M2/M3 server stubs (compile-only): checkout, webhooks/polar, reports, entitlements, _shared/
docs/                SECURITY_ARCHITECTURE.md
public/              favicon.svg, robots.txt
```

## Roadmap

- **M2** — AI report API (`POST /api/reports`) fed only by `buildSanitizedChartPayload`, storage via Supabase/Postgres, report viewer and delivery.
- **M3** — Polar / Lemon Squeezy hosted checkout, HMAC webhook → entitlement row, server-checked unlock, refunds per policy.

## Notes

- Deployment: `main` holds the source, `gh-pages` holds the built site (`npm run deploy`). Pages must serve from the `gh-pages` branch at `/`.
- Contact `hello@sajumemo.app` is a **placeholder** address, not yet open (shown as such in the footer and legal pages).
- Content is for self-reflection and entertainment — not medical, legal, financial or fortune-telling advice (see the in-app Disclaimer).

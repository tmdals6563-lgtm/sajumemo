# 수익화 연결 3분 가이드 — 후원 · 제휴 · 광고

SajuMemo의 수익화는 세 갈래이고, 대부분 빌드 환경변수만 넣으면 켜집니다. 광고와 후원은 기본값이 꺼짐이고, **제휴 카드는 기본값으로 쿠팡 파트너스 공개 링크(`https://link.coupang.com/a/jtAaBxA6yi`)가 연결되어 있습니다**(페이지를 열기만 해서는 외부 요청 0건, 사용자가 버튼을 눌러야 새 창으로 이동).

| 갈래 | 컴포넌트 | 환경변수 | 기본값 |
| --- | --- | --- | --- |
| ① 후원 (Buy Me a Coffee / Ko-fi) | `src/components/SupportCard.tsx` | `VITE_BUYMEACOFFEE_ID` 또는 `VITE_KOFI_ID` | 카드와 비활성 버튼 + “후원 링크는 아직 준비 중” 안내 |
| ② 제휴 (쿠팡 파트너스 · 알리익스프레스 등) | `src/components/AffiliateSlot.tsx` | `VITE_AFFILIATE_URL`, `VITE_AFFILIATE_PARTNER` | 쿠팡 파트너스 카드 표시 (`VITE_AFFILIATE_URL=off`면 숨김 마커만) |
| ③ 광고 (AdSense) | `src/components/AdSlot.tsx` | `VITE_ADSENSE_CLIENT`, `VITE_ADSENSE_SLOT_*` | 숨김 마커만 DOM에 남음 |

광고는 따로 [`AD_SETUP_GUIDE.md`](AD_SETUP_GUIDE.md)에 자세히 적었습니다. 여기서는 후원과 제휴를 3분 안에 끝내는 순서만 다룹니다.

---

## A. Buy Me a Coffee (또는 Ko-fi) 후원 링크 — 3분

후원 카드는 **사주 결과 페이지 하단(리포트 카드 아래)** 과 **전통 점 3종 결과·공유 카드 아래**에 자동으로 나옵니다.

### Buy Me a Coffee

1. <https://www.buymeacoffee.com> 에서 계정을 만듭니다.
2. 대시보드 주소를 확인합니다. `https://www.buymeacoffee.com/<내 ID>` 에서 **`<내 ID>`** 부분만 기억합니다(예: `sajumemo`).
3. 프로젝트 루트 `.env.local`에 한 줄 추가:
   ```bash
   VITE_BUYMEACOFFEE_ID=sajumemo
   ```
4. `npm run build && npm run deploy` → 결과 페이지와 전통 점 결과 아래에서 “커피 한 잔 후원하기” 버튼이 새 창으로 내 후원 페이지를 엽니다.

### Ko-fi

1. <https://ko-fi.com> 에서 계정을 만듭니다.
2. 내 페이지 주소 `https://ko-fi.com/<내 ID>` 의 **`<내 ID>`** 를 확인합니다.
3. `.env.local`에:
   ```bash
   VITE_KOFI_ID=sajumemo
   ```
4. 빌드·배포. (두 변수를 모두 넣으면 Buy Me a Coffee가 먼저 쓰입니다.)

### 확인할 것

- 버튼 링크: `Buy Me a Coffee` → `https://www.buymeacoffee.com/<ID>`, `Ko-fi` → `https://ko-fi.com/<ID>` 로 만들어집니다. ID는 영문·숫자·`_`·`-` 2~40자만 통과하고, 이상한 값(URL, 공백 등)은 무시됩니다.
- 버튼에는 `target="_blank" rel="noopener noreferrer"` 가 붙고, 사이트의 `Referrer-Policy: no-referrer` 때문에 후원 페이지로 주소가 넘어가지 않습니다.
- 후원을 받아도 기능이 잠기거나 광고가 사라지는 구조가 아닙니다. “후원은 자발적이며 어떤 기능도 잠기지 않아요” 문구(`supportNote`)가 함께 보입니다.
- 문구 바꾸기: `src/i18n/ui.ts` 의 `support*` 키(ko/en/ja).

---

## B. 쿠팡 파트너스 / 알리익스프레스 제휴 링크 — 3분

제휴 카드는 **사주 결과 페이지 하단**과 **전통 점 3종 결과 아래**에 들어가 있습니다(`AffiliateSlot placement="result" | "oracle"`). 오방색 다섯 빛 줄무늬가 있는 한지 카드로 나타나며, **기본값으로 이미 쿠팡 파트너스 링크가 연결되어 있습니다**.

### 기본 연결 (지금 배포본)

- 링크: `https://link.coupang.com/a/jtAaBxA6yi` (`src/monetization/monetization.ts`의 `DEFAULT_AFFILIATE_URL`)
- 파트너: `coupang` (`DEFAULT_AFFILIATE_PARTNER`)
- 카드를 다시 숨기려면 `.env.local`에 `VITE_AFFILIATE_URL=off`를 넣고 다시 빌드·배포합니다.

### 다른 쿠팡 파트너스 링크로 바꾸기

1. <https://partners.coupang.com> 에서 가입·승인을 받습니다.
2. 파트너스에서 판매할 상품(예: 오방색 소품, 전통 굿즈)을 골라 **“추적 링크 만들기”**(또는 “짧은 링크”)로 링크를 만듭니다.
   - 결과 주소 예: `https://link.coupang.com/a/abcdEFG`
3. `.env.local`에 두 줄(환경변수가 기본값보다 우선합니다):
   ```bash
   VITE_AFFILIATE_URL=https://link.coupang.com/a/abcdEFG
   VITE_AFFILIATE_PARTNER=coupang
   ```
4. `npm run build && npm run deploy` → 결과 페이지와 전통 점 결과 아래 제휴 카드의 링크가 바뀝니다.

### 알리익스프레스 (AliExpress 포털)

1. 알리익스프레스 어필리에이트 포털(LinkShare/Portals)에 가입합니다.
2. 상품 페이지에서 **“Get a link”**(딥링크)을 만들어 주소를 복사합니다. 예: `https://s.click.aliexpress.com/e/_xxxxx`
3. `.env.local`에:
   ```bash
   VITE_AFFILIATE_URL=https://s.click.aliexpress.com/e/_xxxxx
   VITE_AFFILIATE_PARTNER=aliexpress
   ```
4. 빌드·배포. 다른 제휴처는 `VITE_AFFILIATE_PARTNER=custom`(또는 변수 생략)으로 두면 됩니다.

### 공정위 대가성 문구·투명성 (자동 포함)

- 카드 상단 라벨: **“제휴 · 광고”**(ko) / **“Affiliate · Ad”**(en) / **“アフィリエイト・広告”**(ja), 옆에 “대가성 안내 / Disclosure / 開示” 태그.
- 카드 본문과 버튼 **사이**에 대가성 문구(`affiliateDisclosureCoupang`)가 언어별로 눈에 띄는 안내 상자로 표시됩니다(숨김·축약 없음).
  - ko: “이 포스팅/링크는 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다. 구매 가격은 달라지지 않아요.”
  - en: “This post/link is part of Coupang Partners activity, and SajuMemo receives a certain commission from it at no extra cost to you.”
  - ja: “この投稿／リンクはCoupang Partners（クーパンパートナーズ）活動の一環であり、これに伴い一定の手数料を受け取ります。購入価格は変わりません。”
- 쿠팡 파트너스가 아닌 다른 제휴처로 바꾸면 범용 문구(`affiliateDisclosure`)로 자동 전환됩니다.
- 링크에는 `target="_blank" rel="noopener noreferrer sponsored"` 가 붙습니다(검색엔진에 유료 링크임을 알리고, referrer는 넘기지 않음).
- 제휴처 이름(`AliExpress` 등)은 범용 문구 끝에 자동으로 붙습니다.

### 문구·위치 바꾸기

- 카드 제목/설명/버튼 문구: `src/i18n/ui.ts` 의 `affiliateEyebrow`, `affiliateTag`, `affiliateTitle`, `affiliateBody`, `affiliateCta`, `affiliateDisclosure`, `affiliateDisclosureCoupang`.
- 카드 구조·디자인: `src/components/AffiliateSlot.tsx`, `src/styles/global.css` 의 `.affiliate-*`.
- 카드를 다른 화면에도 넣으려면 `<AffiliateSlot placement="result" />` 처럼 컴포넌트만 추가하면 됩니다(위치 타입은 `src/monetization/monetization.ts` 의 `AFFILIATE_PLACEMENTS`에 추가).

### 주의할 것

- `VITE_AFFILIATE_URL`은 **`https://`** 주소만 통과합니다. `http://`, `javascript:` 같은 잘못된 값은 카드를 꺼진 상태로 남깁니다. `off` / `none` / `disabled`는 명시적으로 끕니다.
- 특정 상품 하나로 고정되지 않게, 상품이 바뀌면 새 추적 링크로 환경변수만 바꿔 다시 배포하면 됩니다.
- 쿠팡 파트너스는 상품 링크를 카페·블로그·SNS 외의 사이트에 쓸 때 운영정책(대가성 문구 표시, 직접 링크 금지 등)을 한 번 확인하세요. 이 카드의 라벨과 안내 상자가 그 기본 요건을 채웁니다.

---

## C. 한 번에 켜기 예시 (`.env.local`)

```bash
# 후원
VITE_BUYMEACOFFEE_ID=sajumemo
# 제휴
VITE_AFFILIATE_URL=https://link.coupang.com/a/abcdEFG
VITE_AFFILIATE_PARTNER=coupang
# 광고 (자세한 내용은 docs/AD_SETUP_GUIDE.md)
VITE_ADSENSE_CLIENT=ca-pub-1234567890123456
VITE_ADSENSE_SLOT_RESULT=1111111111
VITE_ADSENSE_SLOT_ORACLE=2222222222
VITE_ADSENSE_SLOT_REPORT_MID=3333333333
VITE_ADSENSE_SLOT_REPORT_BOTTOM=4444444444
```

`.env.local`은 `.gitignore`에 들어 있어 저장소에 올라가지 않습니다.

## D. 확인 체크리스트

```bash
npm run typecheck
npm test           # src/monetization/monetization.test.ts — 설정 해석·CSP·문구 회귀 테스트
npm run build
```

- 값을 하나도 안 넣은 빌드: 결과 페이지·전통 점 결과·샘플 리포트에서 외부 요청 0건, 콘솔 에러 0건, 숨김 마커(`data-ad-slot`)만 DOM에 존재, 후원 버튼은 비활성, **제휴 카드는 기본 쿠팡 파트너스 링크로 표시**.
- 후원 ID를 넣은 빌드: “커피 한 잔 후원하기” 버튼이 `<a href="https://www.buymeacoffee.com/<ID>" target="_blank" rel="noopener noreferrer">`.
- 제휴 카드(기본값): 결과/전통 점 결과 아래에 제휴 카드, `data-affiliate-provider="coupang"`, `href="https://link.coupang.com/a/jtAaBxA6yi"`, `target="_blank"`, `rel="noopener noreferrer sponsored"`, 언어별 대가성 문구 표시. `VITE_AFFILIATE_URL=off`로 빌드하면 다시 숨김 마커.
- 광고 ID를 넣은 빌드: 각 슬롯에 “광고” 라벨 + AdSense 단위, CSP에 광고 호스트 자동 추가.

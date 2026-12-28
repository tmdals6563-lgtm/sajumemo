# 광고 슬롯 연결 가이드 (AdSense)

SajuMemo는 **무료 + 광고** 모델로 전환했습니다. 지금 배포본에는 광고 스크립트가 들어 있지 않아요. 외부 요청 0건, 콘솔 에러 0건, CSP `connect-src 'none'` 그대로입니다.
광고 ID만 빌드 환경변수에 넣고 다시 배포하면 준비된 슬롯이 바로 켜집니다.

> 후원(Buy Me a Coffee / Ko-fi)과 제휴(쿠팡 파트너스 등) 연결은 [`MONETIZATION_GUIDE.md`](MONETIZATION_GUIDE.md)를 보세요.

---

## 1. 지금 코드에 준비된 것

| 슬롯 ID (`AdSlot id`) | 화면 위치 | 환경변수 (광고 단위 ID) |
| --- | --- | --- |
| `result` | 사주 결과 페이지 — 결과 요약 머리글 바로 아래 | `VITE_ADSENSE_SLOT_RESULT` |
| `oracle` | 전통 점 3종 결과 카드 바로 아래 (결과가 나온 뒤) | `VITE_ADSENSE_SLOT_ORACLE` |
| `report-mid` | 샘플/실시간 리포트 중간 (섹션 사이) | `VITE_ADSENSE_SLOT_REPORT_MID` |
| `report-bottom` | 샘플/실시간 리포트 하단 (요약 포인트 아래) | `VITE_ADSENSE_SLOT_REPORT_BOTTOM` |

- 컴포넌트: `src/components/AdSlot.tsx`
- 설정 해석: `src/ads/ads.ts` → `resolveAdsConfig(env)`
- CSP 확장: `src/ads/csp.ts` → `buildProductionCsp(apiBaseUrl, adsenseClient)`
- 기본 상태(환경변수 비어 있음): 슬롯마다 **숨겨진 마커**만 DOM에 남습니다.
  `<div data-ad-slot="result" data-ad-provider="none" hidden>` — 눈에 보이는 회색 네모 없음, 외부 요청 없음.
- 값이 정상으로 들어오면: `<aside class="ad-slot">` 안에 “광고/Ad/広告” 라벨과
  `<ins class="adsbygoogle" data-ad-client data-ad-slot data-ad-format="auto" data-full-width-responsive="true">`가 렌더링되고,
  AdSense 로더 스크립트(`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=...`)를 한 번만 불러옵니다.
- 인쇄(PDF 저장)에서는 `.ad-slot`이 자동으로 숨겨집니다.

---

## 2. 꼭 먼저: 커스텀 도메인

AdSense는 `github.io` 같은 공유 호스팅 도메인에서 승인이 거절되는 경우가 많습니다. `sajumemo.com` 같은 **커스텀 도메인**을 먼저 붙이는 걸 권합니다.

1. 도메인을 구입합니다(예: `sajumemo.com`).
2. DNS에 GitHub Pages용 레코드를 추가합니다.
   - apex 도메인: `A` 레코드 `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`
   - `www`: `CNAME` → `tmdals6563-lgtm.github.io`
3. GitHub 저장소 → Settings → Pages → Custom domain에 도메인을 넣고 Save.
   - 저장소에 `public/CNAME` 파일(도메인 한 줄)이 자동 커밋됩니다.
   - “Enforce HTTPS”를 켜 둡니다.
4. 도메인이 바뀌면 `index.html`의 `og:url`, `vite.config.ts`의 `base`(현재 `/sajumemo/`), `public/` 경로를 새 주소에 맞게 조정해야 합니다. 커스텀 도메인이 사이트 루트가 되면 `base`를 `'/'`로 바꾸는 것이 보통입니다.
5. 도메인이 연결되면 이 문서 아래 3단계부터 이어서 진행합니다.

---

## 3. AdSense 신청과 광고 단위 만들기

1. [Google AdSense](https://www.google.com/adsense/)에서 계정을 만들고 사이트 URL(예: `https://sajumemo.com`)을 등록합니다.
2. 소유 확인용 스니펫을 사이트 `<head>`에 넣으라는 안내가 나오면, `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-...">` 대신 **이 프로젝트는 환경변수로 넣습니다** (소유 확인은 “사이트 스니펫” 대신 메타 태그/ads.txt 방법을 쓰거나, 확인 기간에만 임시로 `<head>`에 넣어도 됩니다).
3. 승인 후 AdSense → **광고 → 광고 단위별**에서 “디스플레이 광고”를 4개 만듭니다. 이름 예: `result`, `oracle`, `report-mid`, `report-bottom`.
4. 각 광고 단위의 **광고 단위 ID**(숫자만, 예: `1234567890`)를 적어 둡니다.
5. AdSense가 `ads.txt`를 요구하면 `public/ads.txt`를 만들어 아래 한 줄을 넣고 다시 배포합니다.
   ```
   google.com, pub-0000000000000000, DIRECT, f08c47fec0942fa0
   ```
   (`pub-...`는 `VITE_ADSENSE_CLIENT`에서 `ca-`를 뺀 값)

---

## 4. `.env.local`에 값 넣기

프로젝트 루트에 `.env.local` 파일을 만들고 아래 네 줄을 채웁니다(`.env.local`은 git에 올라가지 않습니다).

```bash
VITE_ADSENSE_CLIENT=ca-pub-1234567890123456
VITE_ADSENSE_SLOT_RESULT=1111111111
VITE_ADSENSE_SLOT_ORACLE=2222222222
VITE_ADSENSE_SLOT_REPORT_MID=3333333333
VITE_ADSENSE_SLOT_REPORT_BOTTOM=4444444444
```

검증 규칙은 코드에 들어 있어요.

- `VITE_ADSENSE_CLIENT`는 `ca-pub-` + 숫자 10~20자리만 통과합니다. 형식이 맞지 않으면 광고가 전혀 켜지지 않습니다(안전한 기본값).
- 광고 단위 ID는 숫자 6~20자리만 통과합니다. 빠진 슬롯은 숨김 마커로 남습니다.
- 클라이언트 ID가 없으면 슬롯 ID만 넣어도 아무 일도 일어나지 않습니다.

---

## 5. 빌드·배포와 CSP

```bash
npm run typecheck
npm test
npm run build      # buildProductionCsp(VITE_API_BASE_URL, VITE_ADSENSE_CLIENT)가 자동 적용됨
npm run deploy     # gh-pages 배포
```

- 광고가 꺼져 있으면 CSP는 예전 그대로입니다.
  `script-src 'self'; img-src 'self' data: blob:; connect-src 'none'; frame-src 'none' ...`
- 광고가 켜지면 `src/ads/csp.ts`가 아래 호스트만 연달아 추가합니다.
  - `script-src`: `pagead2.googlesyndication.com`, `*.googlesyndication.com`, `googleads.g.doubleclick.net`, `tpc.googlesyndication.com`, `www.google.com`, `adservice.google.com`, `fundingchoicesmessages.google.com`, `*.adtrafficquality.google`
  - `img-src`: `pagead2.googlesyndication.com`, `*.googlesyndication.com`, `googleads.g.doubleclick.net`, `*.gstatic.com`
  - `frame-src`: `googleads.g.doubleclick.net`, `tpc.googlesyndication.com`, `*.google.com`, `*.googlesyndication.com`, `*.adtrafficquality.google`
  - `connect-src`: 기존 값(기본 `'none'`, API 주소가 있으면 그 origin) 뒤에 위 광고 호스트 추가
  - `font-src`: `'self' data:`
- 다른 광고 네트워크(Ezoic, Carbon Ads, 국내 광고 등)를 붙이려면 `src/ads/csp.ts`의 호스트 목록과 `src/components/AdSlot.tsx`의 렌더링 부분만 바꾸면 됩니다.

---

## 6. 배포 후 확인

1. 개발자 도구 → Network에서 `adsbygoogle.js` 한 번, 광고 iframe/이미지 요청이 보이는지 확인합니다.
2. 화면에서 각 슬롯 위에 “광고” 라벨이 보이는지 확인합니다(한·영·일 모두).
3. 이미지 / 채팅에 사주 결과를 공유할 때 “광고” 자리가 잘리지 않고 자연스러운지 모바일 390px에서 봅니다.
4. 광고를 다시 끄려면 `.env.local`에서 `VITE_ADSENSE_CLIENT`를 지우고 다시 빌드·배포하면 됩니다.

---

## 7. 꼭 지킬 것

- **광고와 콘텐츠는 구분**: “광고/Ad/広告” 라벨(`t.adLabel`)은 지우지 않습니다.
- **개인정보처리방침 5번 “광고를 붙일 때”** 절은 이미 준비되어 있습니다. 광고 사업자·쿠키 사용 내용이 바뀌면 이 문서도 함께 고칩니다.
- 광고 클릭을 유도하는 문구(예: “클릭해 주세요”, “광고 눌러 주세요”)는 넣지 않습니다.
- 한·영·일 문구는 `src/i18n/ui.ts`에서 함께 관리합니다(일본어에 한글 금지 테스트 있음).

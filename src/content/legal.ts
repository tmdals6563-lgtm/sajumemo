import type { Lang } from '../engine/types';

export type LegalKey = 'terms' | 'privacy' | 'refund' | 'disclaimer';

export interface LegalSection {
  heading: string;
  paragraphs?: string[];
  bullets?: string[];
}

export interface LegalDoc {
  title: string;
  updated: string;
  intro: string;
  sections: LegalSection[];
}

export const LEGAL_KEYS: LegalKey[] = ['terms', 'privacy', 'refund', 'disclaimer'];
export const LEGAL_UPDATED = '2026-12-28';

const CONTACT_KO = '문의: hello@sajumemo.app — 이 주소는 정식 오픈 전까지 쓰는 자리 표시용 주소입니다. 정식 주소가 열리면 이 페이지에서 안내합니다.';
const CONTACT_EN = 'Contact: hello@sajumemo.app — this mailbox is a placeholder until launch. The live address will be announced on this page.';
const CONTACT_JA = 'お問い合わせ：hello@sajumemo.app — このアドレスは正式オープン前の仮のものです。正式なアドレスはこのページでお知らせします。';

export const LEGAL: Record<LegalKey, Record<Lang, LegalDoc>> = {
  terms: {
    ko: {
      title: '이용약관',
      updated: LEGAL_UPDATED,
      intro:
        'SajuMemo(이하 “서비스”)를 이용해 주셔서 감사합니다. 이 약관은 서비스의 이용 조건과 이용자와 서비스의 책임 범위를 정합니다.',
      sections: [
        {
          heading: '1. 서비스의 성격',
          paragraphs: [
            'SajuMemo는 한국 사주(四柱) 명리학의 전통을 현대적으로 해석해 자기이해와 오락을 위한 에디토리얼 리포트를 제공하는 웹 서비스입니다. 계산 결과와 해설은 운세·의학·법률·투자 조언이 아니며, 미래를 보장하지 않습니다.',
          ],
        },
        {
          heading: '2. 이용 자격',
          paragraphs: [
            '현재는 회원가입이 없으며, 모든 계산은 이용자의 브라우저 기기 안에서만 이루어집니다. 미성년자가 이용하는 경우에는 보호자의 지도 아래 이용해 주세요.',
            '타인의 생년월일시 등 개인정보를 입력해 결과를 만들거나 전달할 때에는 본인의 동의를 받아야 합니다.',
          ],
        },
        {
          heading: '3. 무료 이용과 광고',
          paragraphs: [
            'SajuMemo는 지금 열려 있는 모든 기능을 무료로 제공합니다. 운영 비용은 사이트에 표시되는 광고와 이용자의 자발적인 후원으로 충당하며, 광고나 제휴 링크가 있는 자리에는 “광고” 또는 “제휴” 표시와 대가성 안내를 붙여 읽을거리와 구분합니다.',
            '나중에 유료 기능(예: 실시간 AI 심층 풀이)을 도입하면 그 기능의 가격, 제공 내용, 환불 조건을 결제 전에 분명히 안내합니다.',
          ],
        },
        {
          heading: '4. 이용자의 의무',
          bullets: [
            '서비스의 계산 결과를 타인에게 불이익을 주거나 괴롭히는 데 사용하지 않습니다.',
            '서비스를 자동화된 대량 요청으로 수집하거나 복제·재판매하지 않습니다.',
            '서비스의 정상 운영을 방해하는 행위를 하지 않습니다.',
          ],
        },
        {
          heading: '5. 지식재산권',
          paragraphs: [
            '서비스의 화면 디자인, 문구, 리포트 양식에 관한 권리는 SajuMemo에 있습니다. 개인적이고 비상업적인 이용과 결과 카드의 개인적 공유는 자유롭게 허용됩니다. 공개된 소스 코드 저장소의 코드는 해당 저장소에 표시된 라이선스를 따릅니다.',
          ],
        },
        {
          heading: '6. 서비스의 변경과 중단',
          paragraphs: [
            '절기 표 등 계산 기준의 개선, 기능 추가, 정기 점검을 위해 서비스의 내용을 변경하거나 일시 중단할 수 있습니다. 중요한 변경은 이 페이지에 안내합니다.',
          ],
        },
        {
          heading: '7. 책임의 제한',
          paragraphs: [
            '서비스는 “있는 그대로” 제공됩니다. 계산 결과의 해석과 그에 따른 결정은 이용자 본인의 책임입니다. 서비스의 고의 또는 중대한 과실이 없는 한, 이용으로 발생한 간접적·부수적 손해에 대해 책임을 지지 않습니다.',
          ],
        },
        {
          heading: '8. 준거법 및 분쟁',
          paragraphs: ['이 약관은 대한민국 법률을 따르며, 서비스 이용과 관련한 분쟁은 서울중앙지방법원을 제1심 관할 법원으로 합니다.'],
        },
        { heading: '9. 문의', paragraphs: [CONTACT_KO] },
      ],
    },
    en: {
      title: 'Terms of Service',
      updated: LEGAL_UPDATED,
      intro:
        'Thank you for using SajuMemo (the “Service”). These terms set out the conditions of use and the limits of responsibility between you and the Service.',
      sections: [
        {
          heading: '1. What the Service is',
          paragraphs: [
            'SajuMemo is a web service that reads the Korean Four Pillars (Saju) tradition in plain modern language, for self-reflection and entertainment. The calculations and readings are not fortune-telling guarantees, nor medical, legal or investment advice.',
          ],
        },
        {
          heading: '2. Who may use it',
          paragraphs: [
            'The current version has no sign-up, and every calculation is performed only inside your browser on your device. Minors should use the Service with a parent or guardian.',
            'If you enter another person’s birth details or share a result that was generated from them, you must have that person’s consent.',
          ],
        },
        {
          heading: '3. Free use and ads',
          paragraphs: [
            'Everything that is open on SajuMemo right now is free. Running costs are covered by advertising on the site and voluntary support from readers, and any ad or affiliate space is marked “Ad” or “Affiliate” with a disclosure so it stays separate from the readings.',
            'If paid features (such as live AI deep readings) are introduced later, their price, what is included and refund conditions will be clearly shown before payment.',
          ],
        },
        {
          heading: '4. Your responsibilities',
          bullets: [
            'Do not use the results to harm or harass another person.',
            'Do not scrape, copy, resell or bulk-collect the Service with automated requests.',
            'Do not interfere with the normal operation of the Service.',
          ],
        },
        {
          heading: '5. Intellectual property',
          paragraphs: [
            'Rights in the Service’s design, copy and report formats belong to SajuMemo. Personal, non-commercial use and sharing your own result card with friends are welcome. Code in the public source repository follows the licence stated in that repository.',
          ],
        },
        {
          heading: '6. Changes and availability',
          paragraphs: [
            'We may change or pause the Service to improve calculation data such as solar-term tables, add features, or perform maintenance. Significant changes will be noted on this page.',
          ],
        },
        {
          heading: '7. Limitation of liability',
          paragraphs: [
            'The Service is provided “as is”. How you interpret a reading and what you decide from it is your own responsibility. Unless caused by our wilful misconduct or gross negligence, we are not liable for indirect or incidental loss arising from use of the Service.',
          ],
        },
        {
          heading: '8. Governing law',
          paragraphs: ['These terms are governed by the laws of the Republic of Korea, and the Seoul Central District Court has jurisdiction in the first instance.'],
        },
        { heading: '9. Contact', paragraphs: [CONTACT_EN] },
      ],
    },
    ja: {
      title: '利用規約',
      updated: LEGAL_UPDATED,
      intro:
        'SajuMemo（以下「本サービス」）をご利用いただきありがとうございます。本規約は、本サービスの利用条件と、利用者および本サービスの責任の範囲を定めるものです。',
      sections: [
        {
          heading: '1. サービスの性質',
          paragraphs: [
            'SajuMemoは、韓国の四柱推命の伝統を現代の言葉で読み直し、自己理解と娯楽のための読みものを提供するウェブサービスです。計算結果や読みものは占い・医療・法律・投資の助言ではなく、未来を保証するものでもありません。',
          ],
        },
        {
          heading: '2. 利用できる方',
          paragraphs: [
            '現在の版には会員登録がなく、計算はすべて利用者のブラウザ内だけで行われます。未成年の方は保護者のもとでご利用ください。',
            '他人の生年月日などを入力して結果を作ったり伝えたりするときは、本人の同意を得てください。',
          ],
        },
        {
          heading: '3. 無料での利用と広告',
          paragraphs: [
            'SajuMemoでいま公開している機能は、すべて無料でご利用いただけます。運営費はサイトに表示する広告と、利用者からの任意の応援でまかなっており、広告やアフィリエイトの場所には「広告」または「アフィリエイト」の表示と開示文を添えて、読みものと区別しています。',
            '将来、有料機能（リアルタイムのAI深掘り鑑定など）を導入するときは、その機能の料金・内容・返金条件を決済前に明確に示します。',
          ],
        },
        {
          heading: '4. 利用者の義務',
          bullets: [
            '計算結果を、他人に不利益を与えたり傷つけたりするために使わないこと。',
            '自動化された大量のリクエストで本サービスを収集・複製・再販売しないこと。',
            '本サービスの正常な運営を妨げる行為をしないこと。',
          ],
        },
        {
          heading: '5. 知的財産権',
          paragraphs: [
            '本サービスの画面デザイン、文章、レポートの形式に関する権利はSajuMemoに帰属します。個人的・非商業的な利用と、ご自身の結果カードの個人的な共有は自由です。公開リポジトリのコードは、そのリポジトリに示されたライセンスに従います。',
          ],
        },
        {
          heading: '6. サービスの変更・中断',
          paragraphs: [
            '二十四節気表など計算基準の改善、機能の追加、定期点検のために、内容を変更したり一時的に中断したりすることがあります。重要な変更はこのページでお知らせします。',
          ],
        },
        {
          heading: '7. 責任の制限',
          paragraphs: [
            '本サービスは「現状のまま」提供されます。計算結果の解釈と、それに基づく判断は利用者ご自身の責任です。当方の故意または重大な過失がない限り、利用によって生じた間接的・付随的な損害については責任を負いません。',
          ],
        },
        {
          heading: '8. 準拠法と紛争',
          paragraphs: ['本規約は大韓民国の法律に従い、本サービスの利用に関する紛争はソウル中央地方裁判所を第一審の管轄裁判所とします。'],
        },
        { heading: '9. お問い合わせ', paragraphs: [CONTACT_JA] },
      ],
    },
  },

  privacy: {
    ko: {
      title: '개인정보처리방침',
      updated: LEGAL_UPDATED,
      intro:
        'SajuMemo는 생년월일시와 출생지처럼 민감할 수 있는 정보를 다루므로, 필요한 최소한만 다루는 것을 원칙으로 합니다. 지금은 광고 스크립트를 불러오지 않으며, 입력하신 정보는 서버로 전송되지 않습니다.',
      sections: [
        {
          heading: '1. 한눈에 보기',
          bullets: [
            '회원가입과 로그인이 없습니다.',
            '생년월일, 양/음력, 출생 도시, 태어난 시각, 성별, 닉네임은 브라우저 기기 안에서만 계산에 쓰이며 서버로 전송되지 않습니다.',
            '입력 정보는 탭을 새로고침하거나 닫으면 즉시 사라집니다.',
            '에너지 카드 이미지에는 생년월일 원문이 들어가지 않습니다.',
            '지금은 광고·분석 도구를 쓰지 않습니다. 광고를 붙이면 이 페이지에서 광고 사업자와 쿠키 사용을 먼저 알려 드립니다.',
          ],
        },
        {
          heading: '2. 기기에서만 처리하는 정보',
          bullets: [
            '생년월일(양력/음력, 윤달 여부) — 만세력 계산',
            '출생 도시 — 시차·서머타임·경도 보정',
            '태어난 시각(모르는 경우 선택 안 함) — 시주와 진태양시 보정',
            '성별 — 대운(운의 흐름) 방향 계산에만 사용',
            '닉네임(선택) — 화면과 에너지 카드 표시에만 사용',
          ],
          paragraphs: ['이 정보들은 계산을 위해 브라우저 메모리에서만 사용되며, 어떤 형태로도 외부로 전송되지 않습니다.'],
        },
        {
          heading: '3. 기기에 저장되는 정보',
          paragraphs: [
            '언어 설정(한국어/영어/일본어)과 화면 테마(라이트/다크)만 브라우저의 localStorage에 저장됩니다. 생년월일시·출생지·닉네임은 저장하지 않습니다.',
          ],
        },
        {
          heading: '4. 서버로 전송되는 정보',
          paragraphs: ['지금 공개된 화면에서는 서버로 전송되는 정보가 없습니다. 콘텐츠 보안 정책(CSP)의 connect-src 설정도 none으로 막아 두어, 페이지가 실수로라도 외부로 요청을 보낼 수 없습니다.'],
        },
        {
          heading: '5. 광고를 붙일 때',
          paragraphs: [
            'SajuMemo는 광고와 이용자의 자발적인 후원으로 운영되는 무료 서비스입니다. 지금은 광고 스크립트를 불러오지 않아 광고 사업자에게 전달되는 정보가 없습니다.',
            '광고를 켜면 Google AdSense 같은 광고 사업자가 쿠키나 기기 식별자를 사용해 이용자의 관심에 맞는 광고를 보여 줄 수 있습니다. 광고 사업자, 쿠키 사용 내용, 거부 방법은 광고를 켜기 전에 이 페이지에서 안내합니다.',
            '광고 영역에는 “광고” 표시를 붙여 사이트의 읽을거리와 구분합니다.',
          ],
        },
        {
          heading: '6. 실시간 AI 풀이를 도입할 때',
          paragraphs: [
            '실시간 AI 심층 풀이를 도입할 때는 이름·이메일·생년월일시 원문·출생 도시를 제외하고, 계산이 끝난 사주 정보(천간지지, 오행 개수, 십신 등)만 정제해 전송합니다. 이 직렬화 함수는 코드에 buildSanitizedChartPayload로 명시되어 있으며, 원문이 섞여 나가지 않는지 자동 테스트로 검증합니다.',
            '전송 범위·보관 기간·처리 위탁 업체가 정해지면 이 페이지에서 먼저 안내합니다.',
          ],
        },
        {
          heading: '7. 보관 기간과 삭제',
          paragraphs: [
            '지금은 서버에 보관하는 개인정보가 없습니다. 언제든 푸터의 “내 기기 데이터 즉시 지우기” 버튼을 눌러 기기에 저장된 언어·테마 설정을 즉시 삭제할 수 있으며, 탭을 닫으면 입력 정보도 함께 사라집니다.',
          ],
        },
        {
          heading: '8. 국외 이전',
          paragraphs: ['지금은 국외로 이전되는 정보가 없습니다. 광고를 켜거나 AI 풀이를 도입하게 되면 이전되는 국가, 항목, 시기와 보호 조치를 사전에 안내합니다.'],
        },
        {
          heading: '9. 이용자의 권리',
          paragraphs: ['이용자는 자신의 정보에 대해 열람, 정정, 삭제를 요구할 수 있습니다. 지금 기기에 저장된 정보는 언어·테마 설정뿐이므로, 버튼 한 번으로 모두 삭제됩니다.'],
        },
        {
          heading: '10. 아동의 개인정보',
          paragraphs: ['지금은 개인정보를 수집하지 않으며, 14세 미만 아동의 개인정보를 의도적으로 수집하지 않습니다.'],
        },
        {
          heading: '11. 방침의 변경과 문의',
          paragraphs: ['이 방침이 바뀌면 이 페이지에 변경 내용과 최신 날짜를 게시합니다.', CONTACT_KO],
        },
      ],
    },
    en: {
      title: 'Privacy Policy',
      updated: LEGAL_UPDATED,
      intro:
        'SajuMemo works with information that can be sensitive — birth date, time and place — so we keep to the minimum needed. No ad script is loaded right now, and nothing you enter is sent to a server.',
      sections: [
        {
          heading: '1. At a glance',
          bullets: [
            'There is no sign-up and no login.',
            'Birth date, solar/lunar choice, birth city, birth time, gender and nickname are used only inside your browser and are never sent to a server.',
            'Your entries disappear as soon as you refresh or close the tab.',
            'The energy card image never contains your raw birth date.',
            'No ad or analytics tools run right now. When ads are switched on, this page will first explain the ad providers and their use of cookies.',
          ],
        },
        {
          heading: '2. Information processed only on your device',
          bullets: [
            'Birth date (solar/lunar, leap month) — Four Pillars calculation',
            'Birth city — time-zone, daylight-saving and longitude correction',
            'Birth time (left blank if unknown) — hour pillar and True Solar Time',
            'Gender — used only to set the direction of your luck cycles',
            'Nickname (optional) — shown on screen and on the energy card',
          ],
          paragraphs: ['This information is held in browser memory for the calculation only and is not transmitted anywhere in any form.'],
        },
        {
          heading: '3. Information stored on your device',
          paragraphs: [
            'Only your language (Korean/English/Japanese) and display theme (light/dark) are stored in localStorage. Birth date, time, place and nickname are not stored.',
          ],
        },
        {
          heading: '4. Information sent to a server',
          paragraphs: [
            'Nothing is sent to a server from the pages that are public right now. The Content Security Policy also sets connect-src to none, so the page cannot make an outbound request even by mistake.',
          ],
        },
        {
          heading: '5. When ads are switched on',
          paragraphs: [
            'SajuMemo is a free service run on advertising and voluntary support from readers. Right now no ad script is loaded, so nothing is shared with ad providers.',
            'When ads are switched on, an ad provider such as Google AdSense may use cookies or device identifiers to show ads based on your interests. The ad providers, their cookie use and how to opt out will be described on this page before ads go live.',
            'Ad spaces carry an “Ad” label so they stay separate from the site’s readings.',
          ],
        },
        {
          heading: '6. When live AI readings arrive',
          paragraphs: [
            'When live AI deep readings are introduced, we will send only the finished saju chart data (pillars, element counts, ten gods and so on) — never your name, email, raw birth date/time or birth city. The serialiser is buildSanitizedChartPayload in the code, and automated tests check that no raw details slip through.',
            'The scope, retention period and processors will be described on this page first.',
          ],
        },
        {
          heading: '7. Retention and deletion',
          paragraphs: [
            'No personal data is kept on a server right now. You can delete the language and theme settings stored on your device at any time with the “Delete data on this device” button in the footer; closing the tab clears your entries.',
          ],
        },
        {
          heading: '8. International transfers',
          paragraphs: ['There are no international transfers right now. If ads are switched on or AI readings are added, the destination country, data and safeguards will be announced in advance.'],
        },
        {
          heading: '9. Your rights',
          paragraphs: ['You may ask to access, correct or delete your information. The only information stored on your device right now is your language and theme settings, so one button removes it all.'],
        },
        {
          heading: '10. Children’s privacy',
          paragraphs: ['The Service does not collect personal information right now and does not knowingly collect personal information from children under 14.'],
        },
        {
          heading: '11. Changes and contact',
          paragraphs: ['If this policy changes, the change and its date will be posted on this page.', CONTACT_EN],
        },
      ],
    },
    ja: {
      title: 'プライバシーポリシー',
      updated: LEGAL_UPDATED,
      intro:
        'SajuMemoは、生年月日・時刻や出生地のように慎重に扱うべき情報をあつかうため、必要な最小限だけを扱うことを原則にしています。いまは広告スクリプトを読み込んでおらず、入力された情報がサーバーへ送られることもありません。',
      sections: [
        {
          heading: '1. ひと目で分かること',
          bullets: [
            '会員登録・ログインはありません。',
            '生年月日、新暦/旧暦の選択、出生地、出生時刻、性別、ニックネームはブラウザ内の計算にだけ使われ、サーバーへは送られません。',
            '入力内容はタブを再読み込みするか閉じると、すぐに消えます。',
            'エネルギーカードの画像に、生年月日の原文は含まれません。',
            'いまは広告・アクセス解析のツールを使っていません。広告を入れるときは、広告事業者とCookieの利用について先にこのページでお知らせします。',
          ],
        },
        {
          heading: '2. 端末内だけで処理する情報',
          bullets: [
            '生年月日（新暦/旧暦、閏月の有無）— 命式の計算',
            '出生地 — 時差・サマータイム・経度の補正',
            '出生時刻（不明な場合は未選択）— 時柱と真太陽時の補正',
            '性別 — 大運（運の流れ）の向きを決めるためだけに使用',
            'ニックネーム（任意）— 画面とエネルギーカードへの表示だけに使用',
          ],
          paragraphs: ['これらの情報は計算のためにブラウザのメモリ内だけで使われ、どのような形でも外部へ送信されません。'],
        },
        {
          heading: '3. 端末に保存される情報',
          paragraphs: [
            'ブラウザのlocalStorageに保存されるのは、言語設定（韓国語/英語/日本語）と画面テーマ（ライト/ダーク）だけです。生年月日・時刻・出生地・ニックネームは保存しません。',
          ],
        },
        {
          heading: '4. サーバーへ送られる情報',
          paragraphs: [
            'いま公開している画面からサーバーへ送られる情報はありません。コンテンツセキュリティポリシー（CSP）のconnect-srcもnoneに設定してあり、ページが誤って外部へリクエストを送ることもできません。',
          ],
        },
        {
          heading: '5. 広告を入れるとき',
          paragraphs: [
            'SajuMemoは広告と利用者からの任意の応援で運営する無料サービスです。いまは広告スクリプトを読み込んでいないため、広告事業者へ渡る情報はありません。',
            '広告を入れるときは、Google AdSenseなどの広告事業者がCookieや端末の識別子を使って、利用者の関心に合わせた広告を表示することがあります。広告事業者、Cookieの利用、拒否の方法は、広告を入れる前にこのページでお知らせします。',
            '広告の場所には「広告」と表示して、サイトの読みものと区別します。',
          ],
        },
        {
          heading: '6. リアルタイムのAI鑑定を導入するとき',
          paragraphs: [
            'リアルタイムのAI深掘り鑑定を導入するときは、名前・メールアドレス・生年月日時の原文・出生地を除き、計算済みの命式情報（干支、五行の数、通変星など）だけを整えて送信します。この直列化関数はコード上でbuildSanitizedChartPayloadとして明示してあり、原文が混ざらないことを自動テストで確認します。',
            '送信範囲・保存期間・処理の委託先が決まりしだい、先にこのページでお知らせします。',
          ],
        },
        {
          heading: '7. 保存期間と削除',
          paragraphs: [
            'いまサーバーに保存している個人情報はありません。フッターの「この端末のデータを削除」ボタンから、端末に保存された言語・テーマ設定をいつでもすぐに削除できます。タブを閉じれば、入力情報も一緒に消えます。',
          ],
        },
        {
          heading: '8. 国外への移転',
          paragraphs: ['いまは国外への移転はありません。広告を入れたりAI鑑定を導入したりする場合は、移転先の国、項目、時期、保護措置を事前にお知らせします。'],
        },
        {
          heading: '9. 利用者の権利',
          paragraphs: ['ご自身の情報について、閲覧・訂正・削除を求めることができます。いま端末に保存されているのは言語・テーマ設定だけなので、ボタンひとつですべて削除できます。'],
        },
        {
          heading: '10. 子どもの個人情報',
          paragraphs: ['いまは個人情報を収集しておらず、14歳未満の子どもの個人情報を意図的に収集することはありません。'],
        },
        {
          heading: '11. ポリシーの変更とお問い合わせ',
          paragraphs: ['このポリシーを変更するときは、変更内容と最新の日付をこのページに掲載します。', CONTACT_JA],
        },
      ],
    },
  },

  refund: {
    ko: {
      title: '환불 정책',
      updated: LEGAL_UPDATED,
      intro:
        '이 환불 정책은 SajuMemo의 유료 기능(이하 “유료 기능”)에 적용됩니다. 지금 열려 있는 기능은 모두 무료이며 결제가 이루어지지 않습니다. 나중에 유료 기능을 도입할 때 이 정책을 바탕으로 환불 기준을 안내합니다.',
      sections: [
        {
          heading: '1. 지금은 결제가 없어요',
          paragraphs: [
            'SajuMemo는 광고와 후원으로 운영되며, 지금 열려 있는 기능은 모두 무료로 볼 수 있습니다. 결제 정보를 받지 않으므로 환불할 금액도 없습니다.',
            '유료 기능이 열리면 가격·제공 내용·환불 조건을 결제 전에 다시 안내합니다.',
          ],
        },
        {
          heading: '2. 유료 기능이 열린 뒤의 기본 원칙',
          paragraphs: [
            '유료 기능은 결제 후 생성이 시작되는 즉시 내용을 열람할 수 있는 디지털 콘텐츠입니다. 생성이 시작된 뒤에는 단순 변심에 의한 환불이 제공되지 않습니다.',
            'SajuMemo는 결제 전에 이 내용을 체크박스로 확인받으며, 확인하지 않으면 결제를 진행할 수 없습니다.',
          ],
        },
        {
          heading: '3. 전액 환불 사유',
          bullets: [
            '결제 후 리포트가 생성되지 않았거나 오류로 내용이 누락된 경우',
            '같은 상품이 중복으로 결제된 경우',
            '주문한 상품과 다른 상품이 제공된 경우',
          ],
          paragraphs: ['위 경우에는 결제 금액 전액(100%)을 환불합니다. 환불은 결제 수단으로 영업일 기준 3~7일 안에 처리됩니다.'],
        },
        {
          heading: '4. 환불 요청 방법',
          paragraphs: [
            '결제 영수증에 표시된 문의처로 주문 번호와 결제 일시를 알려 주세요. 확인 후 환불 사유에 해당하는지 검토하고, 해당하면 즉시 처리합니다.',
          ],
        },
        {
          heading: '5. 환불 대상이 아닌 경우',
          bullets: [
            '리포트의 해석이 기대와 다르거나 마음에 들지 않는다는 이유',
            '이미 생성된 리포트를 모두 열람하고 내려받은 뒤의 단순 변심',
            '이용자가 입력한 생년월일시·출생지·시간 오류로 결과가 달라진 경우(입력 화면에서 다시 계산하는 것은 무료입니다)',
          ],
        },
        {
          heading: '6. 미성년자 결제와 계산 오류',
          paragraphs: [
            '미성년자가 법정대리인의 동의 없이 결제한 경우, 법정대리인이 결제를 취소할 수 있습니다.',
            '만세력 계산 기준의 오류가 확인되면 해당 리포트를 무료로 다시 생성합니다.',
          ],
        },
        { heading: '7. 문의', paragraphs: [CONTACT_KO] },
      ],
    },
    en: {
      title: 'Refund Policy',
      updated: LEGAL_UPDATED,
      intro:
        'This policy applies to paid features on SajuMemo (the “Paid Features”). Everything open right now is free and no payment is taken. When paid features are introduced, we will set out the refund terms on this page based on this policy.',
      sections: [
        {
          heading: '1. No payments right now',
          paragraphs: [
            'SajuMemo is run on ads and support, and everything open right now is free to read. We take no payment details, so there is nothing to refund.',
            'When paid features open, the price, what is included and the refund conditions will be shown again before payment.',
          ],
        },
        {
          heading: '2. Once paid features open',
          paragraphs: [
            'A paid reading is digital content that becomes available to read as soon as generation begins. Once generation has started, refunds for a change of mind are not available.',
            'SajuMemo asks you to confirm this with a checkbox before payment, and payment cannot proceed unless it is checked.',
          ],
        },
        {
          heading: '3. Full refunds',
          bullets: [
            'The reading was not generated after payment, or parts are missing because of an error',
            'The same product was charged twice',
            'A different product from the one ordered was delivered',
          ],
          paragraphs: ['In these cases the full amount (100%) is refunded to the original payment method, usually within 3–7 business days.'],
        },
        {
          heading: '4. How to request a refund',
          paragraphs: [
            'Send the order number and payment time to the contact address on your receipt. We will check the reason against this policy and process eligible refunds promptly.',
          ],
        },
        {
          heading: '5. Not eligible for a refund',
          bullets: [
            'The reading did not match your expectations or preferences',
            'A change of mind after the generated reading has been fully read and downloaded',
            'The result differed because of an incorrect birth date, time or place that you entered (recalculating with correct details is free)',
          ],
        },
        {
          heading: '6. Minors and calculation errors',
          paragraphs: [
            'If a minor paid without a legal guardian’s consent, the guardian may cancel the payment.',
            'If an error in the manseryeok calculation basis is confirmed, we will regenerate that reading free of charge.',
          ],
        },
        { heading: '7. Contact', paragraphs: [CONTACT_EN] },
      ],
    },
    ja: {
      title: '返金ポリシー',
      updated: LEGAL_UPDATED,
      intro:
        'この返金ポリシーは、SajuMemoの有料機能（以下「有料機能」）に適用されます。いま公開している機能はすべて無料で、決済は行われていません。将来有料機能を導入するときは、このポリシーをもとに返金の条件をお知らせします。',
      sections: [
        {
          heading: '1. いまは決済がありません',
          paragraphs: [
            'SajuMemoは広告と応援で運営しており、いま公開している機能はすべて無料でご覧いただけます。決済の情報を受け取っていないため、返金する金額もありません。',
            '有料機能を公開するときは、料金・内容・返金条件を決済前にあらためてお知らせします。',
          ],
        },
        {
          heading: '2. 有料機能が始まった後の基本',
          paragraphs: [
            '有料の読みものは、決済後に作成が始まった時点で内容を閲覧できるデジタルコンテンツです。作成が始まった後は、お客様のご都合による返金はお受けできません。',
            'SajuMemoは決済前にこの点をチェックボックスで確認していただき、確認がない場合は決済を進められません。',
          ],
        },
        {
          heading: '3. 全額返金の対象',
          bullets: [
            '決済後にレポートが作成されなかった、または不具合で内容が欠けていた場合',
            '同じ商品が重複して決済された場合',
            '注文した商品と違う商品が届いた場合',
          ],
          paragraphs: ['これらの場合は、決済金額の全額（100%）を返金します。返金は元の支払い方法へ、営業日で3〜7日ほどで処理されます。'],
        },
        {
          heading: '4. 返金のご依頼方法',
          paragraphs: [
            '決済の領収書に記載の連絡先まで、注文番号と決済日時をお知らせください。内容を確認し、このポリシーの対象であればすぐに手続きします。',
          ],
        },
        {
          heading: '5. 返金の対象外',
          bullets: [
            'レポートの内容が期待と違った、気に入らなかったという理由',
            '作成されたレポートをすべて閲覧・ダウンロードした後のお客様都合による返金',
            '入力された生年月日・出生地・時刻の誤りで結果が変わった場合（入力画面で正しく計算し直すのは無料です）',
          ],
        },
        {
          heading: '6. 未成年者の決済と計算の誤り',
          paragraphs: [
            '未成年の方が法定代理人の同意なく決済した場合、法定代理人は決済を取り消すことができます。',
            '暦の計算基準に誤りが確認された場合は、そのレポートを無料で作り直します。',
          ],
        },
        { heading: '7. お問い合わせ', paragraphs: [CONTACT_JA] },
      ],
    },
  },

  disclaimer: {
    ko: {
      title: '엔터테인먼트 면책 고지',
      updated: LEGAL_UPDATED,
      intro: 'SajuMemo의 모든 결과는 자기이해와 즐거움을 위한 콘텐츠입니다. 아래 내용을 꼭 읽어 주세요.',
      sections: [
        {
          heading: '1. 오락과 자기성찰을 위한 콘텐츠',
          paragraphs: [
            'SajuMemo는 한국 사주 명리학의 전통을 현대적으로 해석한 오락·자기성찰 콘텐츠입니다. 과학적 사실이나 미래의 예측을 보장하지 않으며, 결과를 절대적인 진리로 받아들이지 마세요.',
          ],
        },
        {
          heading: '2. 의료·법률·투자 조언이 아닙니다',
          paragraphs: [
            '건강, 정신 건강, 법률, 세금, 투자, 취업, 이사 등 중요한 결정의 근거로 이 서비스의 결과를 사용하지 마세요. 해당 분야의 자격을 갖춘 전문가와 상담해 주세요.',
          ],
        },
        {
          heading: '3. 계산 기준과 한계',
          bullets: [
            '연주·월주는 24절기의 실제 절입 시각을 기준으로 정합니다(한국천문연구원 음양력 데이터와 절입 시각 표 기반).',
            '시주는 경도 보정과 균시차를 더한 진태양시 기준으로 계산합니다.',
            '한국 출생은 당시의 법정 표준시와 서머타임(1954~1961년 UTC+8:30, 1948~1951·1955~1960·1987~1988년 서머타임)을 반영합니다. 해외 출생은 출생 도시의 시간대와 서머타임을 반영합니다.',
            '태어난 시간을 모르는 경우 시주를 제외한 3기둥으로 계산하며, 절입일에는 한국 표준시 정오를 기준으로 연주·월주를 정합니다.',
            '출생 기록의 정확도, 출생지, 태어난 시각에 따라 결과가 달라질 수 있습니다. 대운의 시작 나이는 전통적인 “3일 = 1년” 기준의 참고값입니다.',
          ],
        },
        {
          heading: '4. 타인의 정보',
          paragraphs: ['타인의 생년월일시로 결과를 만들거나 공유할 때에는 본인의 동의를 받아 주세요.'],
        },
        {
          heading: '5. 책임',
          paragraphs: ['결과를 해석하고 선택하는 책임은 이용자 본인에게 있습니다.'],
        },
        { heading: '6. 문의', paragraphs: [CONTACT_KO] },
      ],
    },
    en: {
      title: 'Entertainment Disclaimer',
      updated: LEGAL_UPDATED,
      intro: 'Everything SajuMemo produces is content for self-reflection and enjoyment. Please read the notes below.',
      sections: [
        {
          heading: '1. Made for entertainment and reflection',
          paragraphs: [
            'SajuMemo is an entertainment and self-reflection service that reinterprets Korean Four Pillars tradition for today. It does not guarantee scientific fact or predict the future, and its readings should not be taken as absolute truth.',
          ],
        },
        {
          heading: '2. Not medical, legal or investment advice',
          paragraphs: [
            'Do not rely on SajuMemo for decisions about health, mental health, legal matters, tax, investments, employment or relocation. Please consult a qualified professional in the relevant field.',
          ],
        },
        {
          heading: '3. How it is calculated — and its limits',
          bullets: [
            'The year and month pillars follow the exact entry moment of the 24 solar terms, using Korea Astronomy and Space Science Institute lunar data and solar-term tables.',
            'The hour pillar uses True Solar Time: longitude correction plus the equation of time.',
            'Births in Korea reflect the legal standard time and daylight saving of the period (UTC+8:30 in 1954–1961; DST in 1948–1951, 1955–1960 and 1987–1988). Births abroad use the birth city’s time zone and daylight saving.',
            'When the birth time is unknown, the saju chart is drawn with three pillars (no hour pillar), and on a solar-term day the year and month pillars follow Korean Standard Time at noon.',
            'Results can differ with the accuracy of the birth record, the birth place and the birth time. The luck-cycle start age is a reference value using the traditional “three days equal one year” rule.',
          ],
        },
        {
          heading: '4. Other people’s information',
          paragraphs: ['If you generate or share a result from another person’s birth details, please have their consent first.'],
        },
        {
          heading: '5. Responsibility',
          paragraphs: ['How you interpret and act on a reading is your own responsibility.'],
        },
        { heading: '6. Contact', paragraphs: [CONTACT_EN] },
      ],
    },
    ja: {
      title: 'エンタメ免責事項',
      updated: LEGAL_UPDATED,
      intro: 'SajuMemoの結果はすべて、自分を知り楽しむためのコンテンツです。以下の内容を必ずお読みください。',
      sections: [
        {
          heading: '1. 娯楽と自己省察のためのコンテンツ',
          paragraphs: [
            'SajuMemoは、韓国の四柱推命の伝統を現代の言葉で読み直した娯楽・自己省察のコンテンツです。科学的な事実や未来の予測を保証するものではなく、結果を絶対の真実として受け取らないでください。',
          ],
        },
        {
          heading: '2. 医療・法律・投資の助言ではありません',
          paragraphs: [
            '健康、メンタルヘルス、法律、税務、投資、就職、引っ越しなど、大切な判断の根拠にこのサービスの結果を使わないでください。それぞれの分野の資格を持つ専門家にご相談ください。',
          ],
        },
        {
          heading: '3. 計算の基準と限界',
          bullets: [
            '年柱・月柱は、二十四節気の実際の節入り時刻を基準に決めます（韓国天文研究院の陰陽暦データと節入り時刻表をもとにしています）。',
            '時柱は、経度補正と均時差を加えた真太陽時で計算します。',
            '韓国での出生は、当時の法定標準時とサマータイム（1954〜1961年はUTC+8:30、1948〜1951・1955〜1960・1987〜1988年はサマータイム）を反映します。海外での出生は、出生地のタイムゾーンとサマータイムを反映します。',
            '出生時刻が不明な場合は時柱を除いた三柱で計算し、節入りの日は韓国標準時の正午を基準に年柱・月柱を決めます。',
            '出生記録の正確さ、出生地、出生時刻によって結果は変わることがあります。大運の開始年齢は、伝統的な「3日＝1年」による参考値です。',
          ],
        },
        {
          heading: '4. 他人の情報',
          paragraphs: ['他人の生年月日・時刻で結果を作ったり共有したりするときは、本人の同意を得てください。'],
        },
        {
          heading: '5. 責任',
          paragraphs: ['結果をどう解釈し、何を選ぶかは、利用者ご本人の責任です。'],
        },
        { heading: '6. お問い合わせ', paragraphs: [CONTACT_JA] },
      ],
    },
  },
};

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
export const LEGAL_UPDATED = '2026-12-27';

const CONTACT_KO = '문의: hello@sajumemo.app — 이 주소는 M1 기간 동안 아직 개설 전인 자리 표시용 주소입니다. 정식 오픈 시 별도로 안내드립니다.';
const CONTACT_EN = 'Contact: hello@sajumemo.app — this mailbox is a placeholder and is not yet open during M1. We will announce the live address when it opens.';

export const LEGAL: Record<LegalKey, { ko: LegalDoc; en: LegalDoc }> = {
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
            '현재 M1 버전은 회원가입이 없으며, 모든 계산은 이용자의 브라우저 기기 안에서만 이루어집니다. 미성년자가 이용하는 경우에는 보호자의 지도 아래 이용해 주세요.',
            '타인의 생년월일시 등 개인정보를 입력해 결과를 만들거나 전달할 때에는 본인의 동의를 받아야 합니다.',
          ],
        },
        {
          heading: '3. 요금과 유료 상품',
          paragraphs: [
            'M1에서는 유료 상품의 구성과 가격만 미리 보여드리며, 실제 결제는 이루어지지 않습니다. 결제 기능이 열리면 상품별 가격·제공 내용·환불 조건을 결제 전에 명확히 안내합니다.',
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
            'SajuMemo is a web service that offers editorial readings of Korean Four Pillars (Saju) tradition for self-reflection and entertainment. The calculations and readings are not fortune-telling guarantees, nor medical, legal or investment advice.',
          ],
        },
        {
          heading: '2. Who may use it',
          paragraphs: [
            'The current M1 version has no sign-up, and every calculation is performed only inside your browser on your device. Minors should use the Service with a parent or guardian.',
            'If you enter another person’s birth details or share a result that was generated from them, you must have that person’s consent.',
          ],
        },
        {
          heading: '3. Prices and paid products',
          paragraphs: [
            'M1 shows the contents and prices of paid products as previews only; no payment is taken. When checkout opens, the price, what is included and the refund conditions will be clearly shown before payment.',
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
  },

  privacy: {
    ko: {
      title: '개인정보처리방침',
      updated: LEGAL_UPDATED,
      intro:
        'SajuMemo는 생년월일시와 출생지처럼 민감할 수 있는 정보를 다루므로, 필요한 최소한만 다루는 것을 원칙으로 합니다. M1에서는 입력하신 정보가 서버로 전송되지 않습니다.',
      sections: [
        {
          heading: '1. 한눈에 보기',
          bullets: [
            'M1은 회원가입·로그인·쿠키·광고·분석 도구를 사용하지 않습니다.',
            '생년월일, 양/음력, 출생 도시, 태어난 시각, 성별, 닉네임은 브라우저 기기 안에서만 계산에 쓰이며 서버로 전송되지 않습니다.',
            '입력 정보는 탭을 새로고침하거나 닫으면 즉시 사라집니다.',
            '에너지 카드 이미지에는 생년월일 원문이 들어가지 않습니다.',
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
            '언어 설정(한국어/영어)과 화면 테마(라이트/다크)만 브라우저의 localStorage에 저장됩니다. 생년월일시·출생지·닉네임은 저장하지 않습니다.',
          ],
        },
        {
          heading: '4. 서버로 전송되는 정보',
          paragraphs: ['M1 기간에는 서버로 전송되는 정보가 없습니다. 콘텐츠 보안 정책(CSP)의 connect-src 설정도 none으로 막아 두어, 페이지가 실수로라도 외부로 요청을 보낼 수 없습니다.'],
        },
        {
          heading: '5. AI 리포트 도입 시(M2 예정)',
          paragraphs: [
            '향후 유료 AI 리포트를 도입할 때는 이름·이메일·생년월일시 원문·출생 도시를 제외하고, 계산이 끝난 사주 정보(천간지지, 오행 개수, 십신 등)만 정제해 전송합니다. 이 직렬화 함수는 코드에 buildSanitizedChartPayload로 명시되어 있으며, 원문이 섞여 나가지 않는지 자동 테스트로 검증합니다.',
            '전송 범위·보관 기간·처리 위탁 업체가 정해지면 결제 전에 이 페이지에서 안내합니다.',
          ],
        },
        {
          heading: '6. 보관 기간과 삭제',
          paragraphs: [
            'M1은 보관하는 개인정보가 없습니다. 언제든 푸터의 “내 기기 데이터 즉시 지우기” 버튼을 눌러 기기에 저장된 언어·테마 설정을 즉시 삭제할 수 있으며, 탭을 닫으면 입력 정보도 함께 사라집니다.',
          ],
        },
        {
          heading: '7. 국외 이전',
          paragraphs: ['M1에서는 국외 이전이 없습니다. M2에서 AI 리포트를 도입하게 되면 이전되는 국가, 항목, 시기와 보호 조치를 사전에 안내합니다.'],
        },
        {
          heading: '8. 이용자의 권리',
          paragraphs: ['이용자는 자신의 정보에 대해 열람, 정정, 삭제를 요구할 수 있습니다. M1에서는 기기에 저장된 정보가 언어·테마 설정뿐이므로, 버튼 한 번으로 모두 삭제됩니다.'],
        },
        {
          heading: '9. 아동의 개인정보',
          paragraphs: ['서비스는 개인정보를 수집하지 않으며, 14세 미만 아동의 개인정보를 의도적으로 수집하지 않습니다.'],
        },
        {
          heading: '10. 방침의 변경과 문의',
          paragraphs: ['이 방침이 바뀌면 이 페이지에 변경 내용과 최신 날짜를 게시합니다.', CONTACT_KO],
        },
      ],
    },
    en: {
      title: 'Privacy Policy',
      updated: LEGAL_UPDATED,
      intro:
        'SajuMemo works with information that can be sensitive — birth date, time and place — so we keep to the minimum needed. In M1, nothing you enter is sent to a server.',
      sections: [
        {
          heading: '1. At a glance',
          bullets: [
            'M1 has no sign-up, no login, no cookies, no ads and no analytics.',
            'Birth date, solar/lunar choice, birth city, birth time, gender and nickname are used only inside your browser and are never sent to a server.',
            'Your entries disappear as soon as you refresh or close the tab.',
            'The energy card image never contains your raw birth date.',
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
            'Only your language (Korean/English) and display theme (light/dark) are stored in localStorage. Birth date, time, place and nickname are not stored.',
          ],
        },
        {
          heading: '4. Information sent to a server',
          paragraphs: [
            'During M1 nothing is sent to a server. The Content Security Policy also sets connect-src to none, so the page cannot make an outbound request even by mistake.',
          ],
        },
        {
          heading: '5. When AI reports arrive (M2, planned)',
          paragraphs: [
            'When paid AI reports are introduced, we will send only the finished saju chart data (pillars, element counts, ten gods and so on) — never your name, email, raw birth date/time or birth city. The serialiser is buildSanitizedChartPayload in the code, and automated tests check that no raw details slip through.',
            'The scope, retention period and processors will be described on this page before any payment is taken.',
          ],
        },
        {
          heading: '6. Retention and deletion',
          paragraphs: [
            'M1 retains no personal data. You can delete the language and theme settings stored on your device at any time with the “Delete data on this device” button in the footer; closing the tab clears your entries.',
          ],
        },
        {
          heading: '7. International transfers',
          paragraphs: ['There are no international transfers in M1. If AI reports are added in M2, the destination country, data and safeguards will be announced in advance.'],
        },
        {
          heading: '8. Your rights',
          paragraphs: ['You may ask to access, correct or delete your information. In M1 the only stored information is your language and theme settings, so one button removes it all.'],
        },
        {
          heading: '9. Children’s privacy',
          paragraphs: ['The Service collects no personal information and does not knowingly collect personal information from children under 14.'],
        },
        {
          heading: '10. Changes and contact',
          paragraphs: ['If this policy changes, the change and its date will be posted on this page.', CONTACT_EN],
        },
      ],
    },
  },

  refund: {
    ko: {
      title: '환불 정책',
      updated: LEGAL_UPDATED,
      intro:
        '이 환불 정책은 유료 디지털 리포트(이하 “리포트”)에 적용됩니다. M1에서는 실제 결제가 이루어지지 않으며, 결제 기능이 열릴 때 이 정책이 그대로 적용됩니다.',
      sections: [
        {
          heading: '1. 생성 시작 후 단순 변심 환불 불가',
          paragraphs: [
            '리포트는 결제 후 생성이 시작되는 즉시 내용을 열람하고 내려받을 수 있는 디지털 콘텐츠입니다. 따라서 리포트 생성이 시작된 뒤에는 단순 변심에 의한 환불이 제공되지 않습니다.',
            'SajuMemo는 결제 전에 이 내용을 체크박스로 확인받으며, 확인하지 않으면 결제를 진행할 수 없습니다.',
          ],
        },
        {
          heading: '2. 전액 환불 사유',
          bullets: [
            '결제 후 리포트가 생성되지 않았거나 오류로 내용이 누락된 경우',
            '같은 상품이 중복으로 결제된 경우',
            '주문한 상품과 다른 상품이 제공된 경우',
          ],
          paragraphs: ['위 경우에는 결제 금액 전액(100%)을 환불해 드립니다. 환불은 결제 수단으로 영업일 기준 3~7일 안에 처리됩니다.'],
        },
        {
          heading: '3. 환불 요청 방법',
          paragraphs: [
            '결제 영수증에 표시된 문의처로 주문 번호와 결제 일시를 알려 주세요. 확인 후 환불 사유에 해당하는지 검토하고, 해당하면 즉시 처리합니다.',
          ],
        },
        {
          heading: '4. 환불 대상이 아닌 경우',
          bullets: [
            '리포트의 해석이 기대와 다르거나 마음에 들지 않는다는 이유',
            '이미 생성된 리포트를 모두 열람하고 내려받은 뒤의 단순 변심',
            '이용자가 입력한 생년월일시·출생지·시간 오류로 결과가 달라진 경우(단, 입력 화면에서 다시 계산하는 것은 무료입니다)',
          ],
        },
        {
          heading: '5. 미성년자 결제',
          paragraphs: ['미성년자가 법정대리인의 동의 없이 결제한 경우, 법정대리인이 결제를 취소할 수 있습니다.'],
        },
        {
          heading: '6. 계산 오류의 무료 재생성',
          paragraphs: ['만세력 계산 기준의 오류가 확인되면 해당 리포트를 무료로 다시 생성해 드립니다.'],
        },
        { heading: '7. 문의', paragraphs: [CONTACT_KO] },
      ],
    },
    en: {
      title: 'Refund Policy',
      updated: LEGAL_UPDATED,
      intro:
        'This policy applies to paid digital reports (the “Report”). No payment is taken during M1; when checkout opens, this policy applies as written.',
      sections: [
        {
          heading: '1. No change-of-mind refunds once generation starts',
          paragraphs: [
            'A Report is digital content that becomes available to read and download as soon as generation begins. Once generation has started, refunds for a change of mind are therefore not available.',
            'SajuMemo asks you to confirm this with a checkbox before payment, and payment cannot proceed unless it is checked.',
          ],
        },
        {
          heading: '2. Full refunds',
          bullets: [
            'The Report was not generated after payment, or parts are missing because of an error',
            'The same product was charged twice',
            'A different product from the one ordered was delivered',
          ],
          paragraphs: ['In these cases the full amount (100%) is refunded to the original payment method, usually within 3–7 business days.'],
        },
        {
          heading: '3. How to request a refund',
          paragraphs: ['Send the order number and payment time to the contact address on your receipt. We will check the reason against this policy and process eligible refunds promptly.'],
        },
        {
          heading: '4. Not eligible for a refund',
          bullets: [
            'The reading did not match your expectations or preferences',
            'A change of mind after the generated Report has been fully read and downloaded',
            'The result differed because of an incorrect birth date, time or place that you entered (recalculating with correct details is free)',
          ],
        },
        {
          heading: '5. Minors',
          paragraphs: ['If a minor paid without a legal guardian’s consent, the guardian may cancel the payment.'],
        },
        {
          heading: '6. Free regeneration for calculation errors',
          paragraphs: ['If an error in the manseryeok calculation basis is confirmed, we will regenerate that Report free of charge.'],
        },
        { heading: '7. Contact', paragraphs: [CONTACT_EN] },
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
  },
};

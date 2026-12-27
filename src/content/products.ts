export type ProductId = 'newyear2027' | 'full' | 'couple' | 'bundle';

export interface ProductCopy {
  name: string;
  tagline: string;
  features: string[];
  questionLine: string;
}

export interface Product {
  id: ProductId;
  priceUSD: number;
  priceKRW: number;
  questions: number;
  badge?: 'popular' | 'best';
  ko: ProductCopy;
  en: ProductCopy;
}

/** M1 shows these as previews only — no payment is taken. */
export const PRODUCTS: Product[] = [
  {
    id: 'newyear2027',
    priceUSD: 4.99,
    priceKRW: 5900,
    questions: 1,
    ko: {
      name: '2027 신년 운세',
      tagline: '한 해의 흐름을 달별로',
      features: ['2027년 월별 흐름 한눈에', '기회의 달 · 주의할 달 표시', '내 질문 1개 답변'],
      questionLine: '질문 1개',
    },
    en: {
      name: '2027 New Year Reading',
      tagline: 'Your year, month by month',
      features: ['Month-by-month outlook for 2027', 'Opportunity months and caution months', 'Your own question, answered'],
      questionLine: '1 question',
    },
  },
  {
    id: 'full',
    priceUSD: 9.99,
    priceKRW: 9900,
    questions: 3,
    badge: 'popular',
    ko: {
      name: '종합 사주 리포트',
      tagline: '타고난 성향부터 10년 대운까지, 한 권의 리포트',
      features: ['성향 · 연애 · 재물 · 커리어 심층 분석', '10년 대운 흐름 해설', '내 질문 3개 답변', '에너지 카드 고화질본'],
      questionLine: '질문 3개',
    },
    en: {
      name: 'Full Saju Report',
      tagline: 'From temperament to a ten-year arc, in one editorial report',
      features: ['Deep dive: temperament, love, wealth, career', 'Your ten-year luck cycle, explained', 'Your own 3 questions, answered', 'High-resolution energy card'],
      questionLine: '3 questions',
    },
  },
  {
    id: 'couple',
    priceUSD: 7.99,
    priceKRW: 7900,
    questions: 2,
    ko: {
      name: '둘이 궁합',
      tagline: '두 사람의 결을 나란히 놓아 보기',
      features: ['케미와 끌림의 지점', '갈등 트리거와 타협법', '관계를 위한 실전 팁', '내 질문 2개 답변'],
      questionLine: '질문 2개',
    },
    en: {
      name: 'Couple Compatibility',
      tagline: 'Two charts laid side by side',
      features: ['Where the chemistry comes from', 'Conflict triggers and how to meet them', 'Practical notes for the relationship', 'Your own 2 questions, answered'],
      questionLine: '2 questions',
    },
  },
  {
    id: 'bundle',
    priceUSD: 12.99,
    priceKRW: 12900,
    questions: 4,
    badge: 'best',
    ko: {
      name: '올인원 번들',
      tagline: '종합 사주 리포트 + 2027 신년 운세',
      features: ['종합 사주 리포트 전체', '2027 신년 운세 전체', '질문 3개 + 1개 합산', '가장 합리적인 가격'],
      questionLine: '질문 4개',
    },
    en: {
      name: 'All-in-one Bundle',
      tagline: 'Full Saju Report + 2027 New Year Reading',
      features: ['The complete Full Saju Report', 'The complete 2027 New Year Reading', 'All 3 + 1 questions included', 'Best value'],
      questionLine: '4 questions',
    },
  },
];

export function formatUSD(price: number): string {
  return `$${price.toFixed(2)}`;
}

export function formatKRW(price: number): string {
  return `${price.toLocaleString('ko-KR')}원`;
}

/** Teaser cards for the blurred deep-report preview. Decorative sample copy only. */
export const LOCKED_PREVIEWS: Array<{ id: string; ko: { title: string; hint: string }; en: { title: string; hint: string } }> = [
  {
    id: 'temperament',
    ko: { title: '성향 심층 분석', hint: '일간과 십신 조합으로 읽는 타고난 기질, 강점과 그림자' },
    en: { title: 'Temperament, in depth', hint: 'The natural grain of your day master and ten gods — gifts and shadows' },
  },
  {
    id: 'love',
    ko: { title: '연애와 관계', hint: '끌리는 사람의 결, 오래가는 관계를 만드는 법' },
    en: { title: 'Love & relationships', hint: 'Who you are drawn to, and how your bonds last' },
  },
  {
    id: 'wealth',
    ko: { title: '재물과 커리어', hint: '돈이 들어오는 방식, 일이 잘 맞는 자리' },
    en: { title: 'Wealth & career', hint: 'How money reaches you, and the work that fits' },
  },
  {
    id: 'arc',
    ko: { title: '10년 대운 흐름', hint: '앞으로의 큰 흐름과 준비할 시기' },
    en: { title: 'The ten-year arc', hint: 'The big current ahead and when to prepare' },
  },
];

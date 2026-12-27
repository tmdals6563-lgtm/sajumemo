import type { Lang } from '../engine/types';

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
  /** Reference price shown to Japanese visitors (JPY). */
  priceJPY: number;
  questions: number;
  badge?: 'popular' | 'best';
  ko: ProductCopy;
  en: ProductCopy;
  ja: ProductCopy;
}

/** M1 shows these as previews only — no payment is taken. */
export const PRODUCTS: Product[] = [
  {
    id: 'newyear2027',
    priceUSD: 4.99,
    priceKRW: 5900,
    priceJPY: 680,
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
    ja: {
      name: '2027年 新年の運勢',
      tagline: '一年の流れを月ごとに',
      features: ['2027年の月別の流れをひと目で', '追い風の月・注意したい月つき', '質問1件にお答えします'],
      questionLine: '質問1件',
    },
  },
  {
    id: 'full',
    priceUSD: 9.99,
    priceKRW: 9900,
    priceJPY: 1480,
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
      tagline: 'From temperament to your ten-year arc, in one report',
      features: ['A close read of temperament, love, wealth and career', 'Your ten-year luck cycle, explained', 'Your own 3 questions, answered', 'High-resolution energy card'],
      questionLine: '3 questions',
    },
    ja: {
      name: '総合四柱推命レポート',
      tagline: '生まれ持った性質から10年の大運まで、一冊のレポートに',
      features: ['性格・恋愛・金運・仕事をじっくり読み解き', '10年の大運の流れを解説', '質問3件にお答えします', '高画質のエネルギーカード'],
      questionLine: '質問3件',
    },
  },
  {
    id: 'couple',
    priceUSD: 7.99,
    priceKRW: 7900,
    priceJPY: 1180,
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
    ja: {
      name: 'ふたりの相性',
      tagline: 'ふたりの命式を並べて読む',
      features: ['惹かれ合うところ', 'ぶつかりやすい点と、すり合わせ方', '関係を長く続けるためのヒント', '質問2件にお答えします'],
      questionLine: '質問2件',
    },
  },
  {
    id: 'bundle',
    priceUSD: 12.99,
    priceKRW: 12900,
    priceJPY: 1980,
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
    ja: {
      name: 'お得なセット',
      tagline: '総合四柱推命レポート＋2027年 新年の運勢',
      features: ['総合四柱推命レポート一式', '2027年 新年の運勢一式', '質問3件＋1件つき', 'いちばんお得な価格'],
      questionLine: '質問4件',
    },
  },
];

export function formatUSD(price: number): string {
  return `$${price.toFixed(2)}`;
}

export function formatKRW(price: number): string {
  return `${price.toLocaleString('ko-KR')}원`;
}

export function formatJPY(price: number): string {
  return `¥${price.toLocaleString('en-US')}`;
}

/** One price display rule for the pricing grid and the checkout preview. */
export function productPrice(product: Product, lang: Lang): { primary: string; secondary: string } {
  if (lang === 'ko') {
    return { primary: formatKRW(product.priceKRW), secondary: formatUSD(product.priceUSD) };
  }
  if (lang === 'ja') {
    return { primary: formatJPY(product.priceJPY), secondary: formatUSD(product.priceUSD) };
  }
  return { primary: formatUSD(product.priceUSD), secondary: formatKRW(product.priceKRW) };
}

/** Teaser cards for the blurred deep-report preview. Decorative sample copy only. */
export const LOCKED_PREVIEWS: Array<{ id: string } & Record<Lang, { title: string; hint: string }>> = [
  {
    id: 'temperament',
    ko: { title: '성향 심층 분석', hint: '일간과 십신 조합으로 읽는 타고난 기질, 강점과 그림자' },
    en: { title: 'Temperament, in depth', hint: 'The natural grain of your day master and ten gods — gifts and shadows' },
    ja: { title: '性格の深掘り', hint: '日干と通変星の組み合わせから読む、生まれ持った気質と強み、影の面' },
  },
  {
    id: 'love',
    ko: { title: '연애와 관계', hint: '끌리는 사람의 결, 오래가는 관계를 만드는 법' },
    en: { title: 'Love & relationships', hint: 'Who you are drawn to, and how your bonds last' },
    ja: { title: '恋愛と関係', hint: '惹かれる相手の形、長く続く関係のつくり方' },
  },
  {
    id: 'wealth',
    ko: { title: '재물과 커리어', hint: '돈이 들어오는 방식, 일이 잘 맞는 자리' },
    en: { title: 'Wealth & career', hint: 'How money reaches you, and the work that fits' },
    ja: { title: 'お金と仕事', hint: 'お金が入ってくる形、うまく回る仕事の場' },
  },
  {
    id: 'arc',
    ko: { title: '10년 대운 흐름', hint: '앞으로의 큰 흐름과 준비할 시기' },
    en: { title: 'The ten-year arc', hint: 'The big current ahead and when to prepare' },
    ja: { title: '10年の大運の流れ', hint: 'これからの大きな流れと、用意しておきたい時期' },
  },
];

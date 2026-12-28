import type { Lang } from '../engine/types';

export type ProductId = 'newyear2027' | 'full' | 'couple' | 'bundle';

export interface ProductCopy {
  name: string;
  tagline: string;
  features: string[];
  questionLine: string;
}

/**
 * Reading types shown in the free + ads model.
 * There are no prices or paid products here: live AI readings are still being prepared,
 * and every card opens the on-device sample report.
 */
export interface Product {
  id: ProductId;
  questions: number;
  ko: ProductCopy;
  en: ProductCopy;
  ja: ProductCopy;
}

export const PRODUCTS: Product[] = [
  {
    id: 'newyear2027',
    questions: 1,
    ko: {
      name: '2027 신년 운세',
      tagline: '한 해의 흐름을 달별로',
      features: ['2027년 월별 흐름 한눈에', '기회의 달 · 주의할 달 표시', '질문 1개에 답하기'],
      questionLine: '질문 1개',
    },
    en: {
      name: '2027 New Year Reading',
      tagline: 'Your year, month by month',
      features: ['Month-by-month outlook for 2027', 'Opportunity months and caution months', 'One question of your own, answered'],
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
    questions: 3,
    ko: {
      name: '종합 사주 리포트',
      tagline: '타고난 성향부터 10년 대운까지, 한 권의 리포트',
      features: ['성향 · 연애 · 재물 · 커리어 심층 분석', '10년 대운 흐름 해설', '질문 3개에 답하기', '에너지 카드 고화질본'],
      questionLine: '질문 3개',
    },
    en: {
      name: 'Full Saju Report',
      tagline: 'From temperament to your ten-year arc, in one report',
      features: ['A close read of temperament, love, wealth and career', 'Your ten-year luck cycle, explained', 'Three questions of your own, answered', 'High-resolution energy card'],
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
    questions: 2,
    ko: {
      name: '둘이 궁합',
      tagline: '두 사람의 결을 나란히 놓아 보기',
      features: ['케미와 끌림의 지점', '갈등 트리거와 타협법', '관계를 위한 실전 팁', '질문 2개에 답하기'],
      questionLine: '질문 2개',
    },
    en: {
      name: 'Couple Compatibility',
      tagline: 'Two charts laid side by side',
      features: ['Where the chemistry comes from', 'Conflict triggers and how to meet them', 'Practical notes for the relationship', 'Two questions of your own, answered'],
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
    questions: 4,
    ko: {
      name: '올인원 세트',
      tagline: '종합 사주 리포트 + 2027 신년 운세',
      features: ['종합 사주 리포트 전체', '2027 신년 운세 전체', '질문 3개 + 1개 합산', '두 리포트를 한 번에'],
      questionLine: '질문 4개',
    },
    en: {
      name: 'All-in-one Set',
      tagline: 'Full Saju Report + 2027 New Year Reading',
      features: ['The complete Full Saju Report', 'The complete 2027 New Year Reading', 'All 3 + 1 questions included', 'Both reports together'],
      questionLine: '4 questions',
    },
    ja: {
      name: 'お得なセット',
      tagline: '総合四柱推命レポート＋2027年 新年の運勢',
      features: ['総合四柱推命レポート一式', '2027年 新年の運勢一式', '質問3件＋1件つき', '二つのレポートをまとめて'],
      questionLine: '質問4件',
    },
  },
];

/** Topic cards for the deep-reading preview (sample wording only, marked 준비 중). */
export const DEEP_PREVIEWS: Array<{ id: string } & Record<Lang, { title: string; hint: string }>> = [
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

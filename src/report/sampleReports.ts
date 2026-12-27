/**
 * SajuMemo M2 — sample report generator (ko / en / ja, 4 products).
 *
 * Used ONLY by the "샘플 리포트 보기" preview while the AI backend is not connected yet.
 * No network call, no payment: the text is composed on-device from the same calculated chart
 * facts the real M2 API would send to the LLM (day master, element counts, ten gods, luck),
 * and passes the same report schema validation as live reports.
 */
import { calculateChart } from '../engine/chart';
import { CONTROLS, GENERATES, pillarJaReading, pillarRoman, splitPillar, stemFromKo } from '../engine/core';
import { buildSanitizedChartPayload, type SanitizedChartPayload } from '../engine/payload';
import type { BirthInput, ElementKey, Lang, TenGodKey } from '../engine/types';
import { DAY_MASTER_CONTENT, type DayMasterCopy } from '../content/dayMasters';
import { DAY_PILLAR_CONTENT, type DayPillarCopy } from '../content/dayPillars';
import { ELEMENT_CONTENT } from '../content/elements';
import { TEN_GOD_CONTENT, type TenGodCopy } from '../content/tenGods';
import {
  PRODUCT_SECTIONS,
  REPORT_SCHEMA_VERSION,
  type EvidenceTag,
  type FollowupAnswer,
  type ProductId,
  type ReportContent,
  type ReportPoint,
  type ReportSection,
} from './schema';

export const DEFAULT_SAMPLE_INPUT: BirthInput = {
  nickname: '',
  calendar: 'solar',
  isLeapMonth: false,
  year: 1998,
  month: 1,
  day: 23,
  cityId: 'seoul',
  timeKnown: true,
  hour: 10,
  minute: 30,
  gender: 'female',
};

export const PARTNER_SAMPLE_INPUT: BirthInput = {
  nickname: '',
  calendar: 'solar',
  isLeapMonth: false,
  year: 1996,
  month: 5,
  day: 12,
  cityId: 'seoul',
  timeKnown: true,
  hour: 14,
  minute: 0,
  gender: 'male',
};

let cachedDefault: SanitizedChartPayload | null = null;
let cachedPartner: SanitizedChartPayload | null = null;

export function defaultSamplePayload(): SanitizedChartPayload {
  if (!cachedDefault) cachedDefault = buildSanitizedChartPayload(calculateChart(DEFAULT_SAMPLE_INPUT));
  return cachedDefault;
}

export function partnerSamplePayload(): SanitizedChartPayload {
  if (!cachedPartner) cachedPartner = buildSanitizedChartPayload(calculateChart(PARTNER_SAMPLE_INPUT));
  return cachedPartner;
}

const ELEMENTS: ElementKey[] = ['wood', 'fire', 'earth', 'metal', 'water'];

type Relation = 'same' | 'resource' | 'output' | 'officer' | 'wealth';

function relationOf(other: ElementKey, dm: ElementKey): Relation {
  if (other === dm) return 'same';
  if (GENERATES[other] === dm) return 'resource';
  if (GENERATES[dm] === other) return 'output';
  if (CONTROLS[other] === dm) return 'officer';
  return 'wealth';
}

function elementGenerating(target: ElementKey): ElementKey {
  return (Object.keys(GENERATES) as ElementKey[]).find((k) => GENERATES[k] === target) ?? target;
}

function elementControlling(target: ElementKey): ElementKey {
  return (Object.keys(CONTROLS) as ElementKey[]).find((k) => CONTROLS[k] === target) ?? target;
}

interface CycleFact {
  hangul: string;
  label: string;
  element: ElementKey;
  relation: Relation;
  startAge: number;
  endAge: number;
}

export interface SampleFacts {
  lang: Lang;
  dmKo: string;
  dmJa: string;
  dmHanja: string;
  dmRoman: string;
  dmElement: ElementKey;
  dmCopy: DayMasterCopy;
  dpHangul: string;
  dpCopy: DayPillarCopy;
  hasHour: boolean;
  counts: Record<ElementKey, number>;
  total: number;
  strongest: ElementKey;
  strongestCount: number;
  strongestPct: number;
  missing: ElementKey[];
  gods: Record<TenGodKey, number>;
  topGods: Array<{ key: TenGodKey; count: number; copy: TenGodCopy }>;
  officer: number;
  wealth: number;
  output: number;
  peer: number;
  resource: number;
  jeongjae: number;
  pyeonjae: number;
  jeonggwan: number;
  pyeongwan: number;
  luckDirection: 'forward' | 'backward';
  luckStartYears: number;
  luckStartMonths: number;
  cycles: CycleFact[];
  partner?: SampleFacts;
}

function computeFacts(payload: SanitizedChartPayload, lang: Lang, partnerPayload?: SanitizedChartPayload | null): SampleFacts {
  const dm = payload.dayMaster;
  const day = payload.pillars.find((p) => p.key === 'day') ?? payload.pillars[payload.pillars.length - 1];
  const dpHangul = `${day.stem}${day.branch}`;
  const counts = { ...payload.elements.counts };
  const total = payload.elements.total;
  const sorted = [...ELEMENTS].sort((a, b) => counts[b] - counts[a]);
  const strongest = sorted[0];
  const gods = Object.fromEntries(
    ['bigyeon', 'geopjae', 'siksin', 'sanggwan', 'pyeonjae', 'jeongjae', 'pyeongwan', 'jeonggwan', 'pyeonin', 'jeongin'].map((k) => [
      k,
      payload.tenGods.find((t) => t.key === k)?.count ?? 0,
    ]),
  ) as Record<TenGodKey, number>;

  const topGods = [...payload.tenGods]
    .filter((t) => t.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, 2)
    .map((t) => ({ key: t.key, count: t.count, copy: TEN_GOD_CONTENT[t.key][lang] }));

  const startYears = Math.floor(payload.luck.startAgeMonths / 12);
  const startMonths = payload.luck.startAgeMonths % 12;
  const cycles: CycleFact[] = payload.luck.cycles.slice(0, 3).map((hangul, i) => {
    const stemKo = splitPillar(hangul).stemKo;
    const element = stemFromKo(stemKo).element;
    return {
      hangul,
      label: lang === 'ko' ? hangul : lang === 'ja' ? pillarJaReading(hangul) : pillarRoman(hangul),
      element,
      relation: relationOf(element, dm.element),
      startAge: startYears + i * 10,
      endAge: startYears + i * 10 + 10,
    };
  });

  const facts: SampleFacts = {
    lang,
    dmKo: dm.ko,
    dmJa: stemFromKo(dm.ko).ja,
    dmHanja: dm.hanja,
    dmRoman: dm.roman,
    dmElement: dm.element,
    dmCopy: DAY_MASTER_CONTENT[dm.ko][lang],
    dpHangul,
    dpCopy: DAY_PILLAR_CONTENT[dpHangul][lang],
    hasHour: payload.hasHour,
    counts,
    total,
    strongest,
    strongestCount: counts[strongest],
    strongestPct: Math.round((counts[strongest] / total) * 100),
    missing: ELEMENTS.filter((e) => counts[e] === 0),
    gods,
    topGods,
    officer: gods.jeonggwan + gods.pyeongwan,
    wealth: gods.jeongjae + gods.pyeonjae,
    output: gods.siksin + gods.sanggwan,
    peer: gods.bigyeon + gods.geopjae,
    resource: gods.jeongin + gods.pyeonin,
    jeongjae: gods.jeongjae,
    pyeonjae: gods.pyeonjae,
    jeonggwan: gods.jeonggwan,
    pyeongwan: gods.pyeongwan,
    luckDirection: payload.luck.direction,
    luckStartYears: startYears,
    luckStartMonths: startMonths,
    cycles,
  };
  if (partnerPayload) facts.partner = computeFacts(partnerPayload, lang);
  return facts;
}

function elName(el: ElementKey, lang: Lang): string {
  return ELEMENT_CONTENT[el][lang].name;
}

function elStrong(el: ElementKey, lang: Lang): string {
  return ELEMENT_CONTENT[el][lang].strong;
}

function elAbsent(el: ElementKey, lang: Lang): string {
  return ELEMENT_CONTENT[el][lang].absent;
}

const SECTION_TITLES: Record<Lang, Record<string, string>> = {
  ko: {
    temperament: '타고난 기질',
    love: '연애와 관계',
    wealth: '재물과 돈의 흐름',
    career: '일과 커리어',
    luck_10y: '10년 대운',
    chemistry: '케미와 끌림',
    conflict: '부딪히는 지점',
    tips: '오래 가는 법',
    year_overview: '2027년의 큰 흐름',
    months_1_3: '1–3월 · 겨울 끝에서 초봄',
    months_4_6: '4–6월 · 봄에서 초여름',
    months_7_9: '7–9월 · 한여름에서 초가을',
    months_10_12: '10–12월 · 초가을에서 초겨울',
    opportunity: '기회의 달',
    caution: '조심할 달',
  },
  en: {
    temperament: 'Temperament',
    love: 'Love and relationships',
    wealth: 'Money and wealth',
    career: 'Work and career',
    luck_10y: 'The ten-year luck cycle',
    chemistry: 'Chemistry',
    conflict: 'Where you clash',
    tips: 'Making it last',
    year_overview: 'The shape of 2027',
    months_1_3: 'Jan–Mar · Late winter into spring',
    months_4_6: 'Apr–Jun · Spring into early summer',
    months_7_9: 'Jul–Sep · High summer into early autumn',
    months_10_12: 'Oct–Dec · Autumn into early winter',
    opportunity: 'Months with momentum',
    caution: 'Months to move gently',
  },
  ja: {
    temperament: '生まれ持った気質',
    love: '恋愛と関係',
    wealth: 'お金と財',
    career: '仕事とキャリア',
    luck_10y: '10年の大運',
    chemistry: '惹かれ合う点',
    conflict: 'ぶつかりやすい点',
    tips: '長く続けるために',
    year_overview: '2027年の大きな流れ',
    months_1_3: '1〜3月・冬の終わりから初春',
    months_4_6: '4〜6月・春から初夏',
    months_7_9: '7〜9月・盛夏から初秋',
    months_10_12: '10〜12月・秋から初冬',
    opportunity: '追い風の月',
    caution: '気をつけたい月',
  },
};

type SectionBody = { paragraphs: string[]; evidence: EvidenceTag[]; bullets?: string[] };

// ============================================================================
// Korean
// ============================================================================

const KO_RELATION: Record<Relation, string> = {
  same: '나와 같은 결이라 기운이 겹쳐 드러나는 쪽',
  resource: '나를 받쳐 주고 힘을 보태는 쪽',
  output: '내가 기운을 써서 밖으로 내보내는 쪽',
  officer: '나를 다잡고 책임을 지우는 쪽',
  wealth: '내가 다루고 손에 넣어야 하는 쪽',
};

const KO_MONEY_TIP: Record<ElementKey, string> = {
  wood: '나무가 가장 많아 새 일에 돈이 먼저 나가는 쪽입니다. 벌리는 씀씀이보다 씨앗 자금을 따로 떼어 두는 편이 남습니다.',
  fire: '불이 가장 많아 감정이 오르면 지갑이 먼저 열립니다. 큰 지출은 하루 묵혔다가 결정하는 규칙이 약이 됩니다.',
  earth: '흙이 가장 많아 안전한 곳에 묶어 두려는 성향이 큽니다. 굳은 곳에만 두지 말고 한 갈래는 일에 다시 쓰는 편이 좋습니다.',
  metal: '금이 가장 많아 계산이 빠르고 새는 곳을 잘 찾습니다. 다만 아끼는 만큼 사람에게 쓰는 돈을 아깝게 여기지 않게 해요.',
  water: '물이 가장 많아 돈이 여기저기 흘러다니기 쉽습니다. 통장을 나눠 흐름을 눈에 보이게 해 두면 모이기 시작합니다.',
};

const KO_GOD_MONEY: Record<TenGodKey, string> = {
  bigyeon: '비견이 재성과 부딪히면 동업이나 지인 거래에서 돈 계산이 흐려지기 쉬워요. 나누는 기준을 글로 남기세요.',
  geopjae: '겁재가 재성을 흔들면 한 번에 크게 쓰는 충동이 올 수 있어요. 결제 전 하루 기다리는 것만으로 막힙니다.',
  siksin: '식신이 재성을 살리면 꾸준히 만들어 내는 일에서 소득이 따라옵니다. 잘하는 것을 반복하는 쪽이 이깁니다.',
  sanggwan: '상관이 재성을 살리면 재주와 말솜씨로 벌어들이는 쪽입니다. 다만 말이 앞서 계약이 흐려지지 않게 확인하세요.',
  pyeonjae: '편재가 있으면 기회가 넓게 오가서 여러 곳을 봐야 합니다. 다만 씀씀이도 같이 커지기 쉬워요.',
  jeongjae: '정재가 있어 꾸준히 벌어 지키는 방식이 몸에 맞습니다. 급한 한 방보다 쌓는 쪽이 이득입니다.',
  pyeongwan: '편관이 강하면 성과 압박이 돈을 부르지만, 몸을 혹사시키며 버는 쪽이 될 수 있어요. 속도를 조절하세요.',
  jeonggwan: '정관이 있으면 직장과 제도 안에서 소득이 안정됩니다. 맡은 자리의 신뢰가 곧 재물이 됩니다.',
  pyeonin: '편인이 있으면 남다른 길에서 돈이 나옵니다. 다만 생각만 길어지지 않게 실행 날짜를 정하세요.',
  jeongin: '정인이 있으면 배움과 자격이 소득의 바탕이 됩니다. 자격증이나 과정 하나가 수입을 올립니다.',
};

const KO_CAREER: Record<TenGodKey, string> = {
  bigyeon: '비견이 강한 편이니 동료와 나란히 설 때 힘이 납니다. 다만 주도권 다툼은 미리 역할을 나눠 두면 줄어요.',
  geopjae: '겁재가 있어 승부처에서 과감해집니다. 판을 키우는 자리보다 한 번에 하나를 끝내는 쪽이 남는 이득이 됩니다.',
  siksin: '식신이 있어 만들어 내는 일, 꾸준히 결과가 쌓이는 일에서 힘이 납니다.',
  sanggwan: '상관이 있어 틀을 깨는 기획과 표현에서 재능이 드러납니다. 말보다 결과물로 보여 줄 때 인정받아요.',
  pyeonjae: '편재가 있어 사람과 기회를 넓게 다루는 일이 맞습니다.',
  jeongjae: '정재가 있어 기준이 분명한 일, 관리와 운영 쪽이 맞습니다.',
  pyeongwan: '편관이 있어 압박이 큰 자리에서 오히려 강해집니다.',
  jeonggwan: '정관이 있어 책임과 절차가 분명한 자리에서 신뢰를 얻습니다.',
  pyeonin: '편인이 있어 남들이 안 가는 길에서 답을 찾습니다.',
  jeongin: '정인이 있어 배움을 바탕으로 사람을 가르치거나 돕는 자리가 잘 맞습니다.',
};

const KO_LUCK_REL: Record<Relation, string> = {
  same: '내 기운이 한껏 드러나는 10년입니다. 내 이름으로 밀어붙일 일을 고르면 좋아요.',
  resource: '나를 받쳐 주는 기운이 들어와 배움과 자격, 뒤에서 도와주는 사람이 붙는 시기입니다.',
  output: '내 기운을 밖으로 써 내는 시기입니다. 만들어 내고 표현하는 일이 잘 풀리지만 지치지 않게 나눠서 쓰세요.',
  officer: '책임과 압박이 늘어나는 시기입니다. 버티기보다 기준을 세워 맡을 것만 맡으면 오히려 자리가 올라갑니다.',
  wealth: '내가 다루고 얻어야 할 것들이 눈에 들어오는 시기입니다. 기회를 잡되 지키는 규칙을 함께 세우세요.',
};

const KO_REL_SHORT: Record<Relation, string> = {
  same: '같은 기운',
  resource: '나를 돕는 기운',
  output: '내가 내보내는 기운',
  officer: '나를 누르는 기운',
  wealth: '내가 다루는 기운',
};

const KO_MONTHS: Record<ElementKey, string> = {
  wood: '2~4월',
  fire: '5~7월',
  earth: '4월·7월·10월 환절기',
  metal: '8~10월',
  water: '11월~1월',
};

function koSections(f: SampleFacts, p: SampleFacts | null): Record<string, SectionBody> {
  const dm = `${f.dmHanja}(${f.dmKo})`;
  const strongName = elName(f.strongest, 'ko');
  const missingText = f.missing.length
    ? `${f.missing.map((e) => elName(e, 'ko')).join('·')} 기운이 하나도 없습니다.`
    : '오행 다섯이 모두 들어 있습니다.';
  const godLine = f.topGods.length
    ? `십신에서는 ${f.topGods.map((g) => `${g.copy.name} ${g.count}개`).join(', ')}가 가장 눈에 띕니다.`
    : '';
  const dpLine = `일주는 ${f.dpCopy.name} — ${f.dpCopy.line}`;

  const officerLine =
    f.officer > 0
      ? `관성이 ${f.officer}개라 관계에서 책임과 예의를 먼저 봅니다. 상대가 신뢰를 보여 줄 때 마음이 열리고, 말보다 꾸준한 행동이 오래 남습니다.`
      : '관성이 없어 관계를 틀에 맞추기보다 편안한 사이를 원합니다. 서로 기대는 방식이 다를 때 서운함이 생기기 쉬워요.';
  const wealthLoveLine =
    f.wealth > 0
      ? `재성이 ${f.wealth}개로 좋아하는 사람에게 아낌없이 쓰는 쪽입니다. 먼저 다 주고 지치지 않도록 속도를 맞추세요.`
      : '재성이 없어 상대에게 먼저 다가가기보다 상대가 다가와 줄 때 마음이 움직입니다. 표현을 조금 더 보태 보세요.';
  const peerLoveLine =
    f.peer > 0
      ? `비견·겁재가 ${f.peer}개 있어 친구처럼 편한 사이에서 끌림이 큽니다. 고집이 부딪히면 한 박자 쉬어 가는 대화가 약이 됩니다.`
      : '비견·겁재가 없어 상대의 결에 맞춰 주는 편입니다. 내가 원하는 것을 말로 먼저 꺼내 보세요.';

  const luckDirLine =
    f.luckDirection === 'forward'
      ? '대운은 순행으로, 다음 절기를 향해 앞으로 흐릅니다. 새로 열리는 쪽으로 움직일 때 힘이 실립니다.'
      : '대운은 역행으로, 지나온 절기를 돌아보며 안쪽으로 흐릅니다. 익혀 온 것을 정리하고 다듬을 때 힘이 실립니다.';
  const firstCycle = f.cycles[0];
  const luckStartText =
    f.luckStartMonths > 0
      ? `${f.luckStartYears}년 ${f.luckStartMonths}개월`
      : `${f.luckStartYears}년`;

  const resourceEl = elementGenerating(f.dmElement);
  const officerEl = elementControlling(f.dmElement);
  const opportunityMonths = KO_MONTHS[resourceEl];
  const cautionMonths = KO_MONTHS[officerEl];
  const fireRel = relationOf('fire', f.dmElement);
  const earthRel = relationOf('earth', f.dmElement);

  const strengthTip = `내 기운을 돕는 ${elName(resourceEl, 'ko')}(${opportunityMonths})이 들어오는 때에 중요한 일을 배치하면 됩니다.`;
  const cautionTip = `반대로 ${elName(officerEl, 'ko')}(${cautionMonths})이 들어오는 때는 약속을 줄이고 몸을 먼저 챙기세요.`;

  const seasonText = (seasonEl: ElementKey, extraEl: ElementKey, seasonName: string, advice: string): string[] => {
    const a = f.counts[seasonEl];
    const b = f.counts[extraEl];
    const aLine = a > 0 ? `${elName(seasonEl, 'ko')} ${a}개` : `${elName(seasonEl, 'ko')} 0개`;
    const bLine = b > 0 ? `${elName(extraEl, 'ko')} ${b}개` : `${elName(extraEl, 'ko')} 0개`;
    return [
      `${seasonName}입니다. 이 구간에는 ${elName(seasonEl, 'ko')} 기운과 ${elName(extraEl, 'ko')} 기운이 함께 올라옵니다. 내 사주에는 ${aLine}, ${bLine}가 놓여 있어요.`,
      `${advice} ${a === 0 ? elAbsent(seasonEl, 'ko') : ''}`.trim(),
    ];
  };

  const sections: Record<string, SectionBody> = {
    temperament: {
      paragraphs: [
        `${dm} 일간은 ${f.dmCopy.epithet} 쪽으로 기웁니다. ${f.dmCopy.body[0]}`,
        `${f.dmCopy.body[1]}`,
        `오행은 총 ${f.total}글자 중 ${strongName} ${f.strongestCount}개(${f.strongestPct}%)로 가장 무겁고, ${missingText} ${elStrong(f.strongest, 'ko')} ${godLine} ${dpLine}`,
      ],
      evidence: ['day_master', 'elements', 'ten_gods'],
    },
    love: {
      paragraphs: [
        `${officerLine} ${wealthLoveLine}`,
        `${peerLoveLine} 오행에서는 ${strongName} 기운이 ${f.strongestCount}개로 가장 큽니다. ${elName(f.strongest, 'ko')} 쪽으로 기운이 쏠린 만큼 관계에서도 이 결이 먼저 나오니, 상대가 다른 결로 반응할 때 조급해하지 않는 것이 좋습니다.`,
      ],
      evidence: ['ten_gods', 'elements'],
    },
    wealth: {
      paragraphs: [
        `재성은 ${f.wealth}개입니다. ${f.jeongjae > 0 ? `정재가 ${f.jeongjae}개로 꾸준히 벌어 지키는 방식이 몸에 맞습니다.` : ''} ${f.pyeonjae > 0 ? `편재가 ${f.pyeonjae}개로 기회가 넓게 오가는 쪽도 함께 봅니다.` : ''} ${f.wealth === 0 ? '재성이 없어 돈이 한 번에 크게 들어오기보다 손에 익은 일에서 천천히 쌓이는 흐름입니다. 벌이의 씨앗을 먼저 심하세요.' : ''} ${f.topGods[0] ? KO_GOD_MONEY[f.topGods[0].key] : ''}`,
        `${KO_MONEY_TIP[f.strongest]} ${f.missing.length ? elAbsent(f.missing[0], 'ko') : ''} ${f.output > 0 ? `식신·상관이 ${f.output}개라 재성을 밀어 주는 재주가 있습니다. ${strengthTip}` : `식신·상관이 없어 재주를 돈으로 바꾸는 연습이 필요합니다. ${strengthTip}`}`,
      ],
      evidence: ['ten_gods', 'elements'],
    },
    career: {
      paragraphs: [
        `일이 향하는 방향은 십신의 배열이 먼저 알려 줍니다. 관성 ${f.officer}개, 식신·상관 ${f.output}개, 인성 ${f.resource}개입니다. ${f.topGods.map((g) => KO_CAREER[g.key]).join(' ')}`,
        `${f.dmCopy.title} 일간은 ${f.dmCopy.keywords.join('·')}의 결로 일합니다. ${luckDirLine} ${firstCycle ? `${firstCycle.startAge}세 무렵 들어오는 첫 대운 ${firstCycle.label}은 ${KO_RELATION[firstCycle.relation]}이라, 이 시기의 일 선택은 ${elName(firstCycle.element, 'ko')} 기운이 강한 분야와 맞물릴 때 오래갑니다.` : ''}`,
      ],
      evidence: ['ten_gods', 'day_master', 'luck'],
    },
    luck_10y: {
      paragraphs: [
        `${luckDirLine} 대운은 ${luckStartText} 무렵 시작해 10년마다 바뀝니다.`,
        ...f.cycles.map(
          (c) =>
            `${c.startAge}~${c.endAge}세 ${c.label} 대운은 ${elName(c.element, 'ko')} 기운이 들어오는 구간입니다. ${KO_REL_SHORT[c.relation]} — ${KO_LUCK_REL[c.relation]}`,
        ),
      ],
      evidence: ['luck', 'day_master'],
    },
    chemistry: p
      ? {
          paragraphs: [
            `두 일간은 ${f.dmHanja}(${elName(f.dmElement, 'ko')})와 ${p.dmHanja}(${elName(p.dmElement, 'ko')})입니다. ${elName(f.dmElement, 'ko')}이 ${elName(p.dmElement, 'ko')}에게 ${KO_REL_SHORT[relationOf(f.dmElement, p.dmElement)]}이라, 끌림은 ${KO_RELATION[relationOf(p.dmElement, f.dmElement)]}에서 먼저 생깁니다.`,
            `오행을 견주면 내 사주는 ${elName(f.strongest, 'ko')} ${f.strongestCount}개, 상대는 ${elName(p.strongest, 'ko')} ${p.strongestCount}개로 무게의 중심이 다릅니다. ${f.missing.length ? `내게 없는 ${f.missing.map((e) => elName(e, 'ko')).join('·')} 기운을 상대가 ${f.missing.map((e) => p.counts[e]).join('·')}개 갖고 있어, 서로에게 없는 것을 채워 주는 사이입니다.` : '둘 다 오행이 고루 있어 서로의 결을 닮아 가는 편입니다.'} 십신은 내 쪽 ${f.topGods.map((g) => `${g.copy.name} ${g.count}개`).join(', ')}, 상대 쪽 ${p.topGods.map((g) => `${g.copy.name} ${g.count}개`).join(', ')}가 중심입니다.`,
          ],
          evidence: ['day_master', 'elements', 'ten_gods'],
        }
      : {
          paragraphs: [
            '상대의 사주가 함께 들어오지 않아 내 사주에서 관계로 드러나는 결만 읽습니다.',
            `${dm} 일간은 관계에서 ${KO_RELATION[relationOf(f.dmElement, f.dmElement)]}으로 나서는 편입니다. ${f.dpCopy.name} 일주의 ${f.dpCopy.line} `,
          ],
          evidence: ['day_master', 'elements'],
        },
    conflict: p
      ? {
          paragraphs: [
            `부딪히는 지점은 ${elName(p.dmElement, 'ko')}이 ${elName(f.dmElement, 'ko')}에게 ${KO_REL_SHORT[relationOf(p.dmElement, f.dmElement)]}이라는 데서 시작됩니다. ${KO_RELATION[relationOf(p.dmElement, f.dmElement)]}이라, 같은 일을 겪어도 상대는 자기 방식으로 밀고 내 쪽은 자기 속도를 지키려 합니다.`,
            `상대 사주에는 ${elName(p.strongest, 'ko')}이 ${p.strongestCount}개로 가장 많습니다. 내 ${elName(f.strongest, 'ko')} ${f.strongestCount}개와 견줄 때, ${p.strongest === f.strongest ? '같은 기운이 겹쳐 고집이 만나면 양보가 늦어집니다. 결정을 미루지 말고 한 사람이 마무리하는 규칙을 정하세요.' : '서로 다른 기운이 서로를 자극하는 쪽이라 상대의 말투를 내 기준으로 해석하지 않는 연습이 필요합니다.'}`,
          ],
          evidence: ['day_master', 'elements'],
        }
      : {
          paragraphs: ['상대 사주가 없어 두 사람 사이의 충돌은 다루지 않습니다.', `내 사주 안에서는 ${elName(f.strongest, 'ko')} ${f.strongestCount}개와 ${f.missing.length ? `비어 있는 ${elName(f.missing[0], 'ko')}` : '고른 오행'} 사이의 긴장이 관계에서 반복되는 주제로 나타납니다.`],
          evidence: ['elements'],
        },
    tips: {
      paragraphs: [
        '두 사람이 오래 가도록 아래 세 가지를 제안합니다.',
      ],
      bullets: [
        `${f.dmCopy.title}인 내가 지칠 때는 말이 줄어듭니다. 조용함을 거절이 아니라 충전으로 읽어 주세요.`,
        `서로 다른 오행(${elName(f.strongest, 'ko')}·${p ? elName(p.strongest, 'ko') : elName(elementControlling(f.dmElement), 'ko')})이 만나는 지점은 정기적으로 함께 움직이는 일로 풀면 좋습니다.`,
        `결정을 미룰 때는 하루 안에 다시 꺼내는 규칙을 정해 두면 서운함이 쌓이지 않습니다.`,
      ],
      evidence: ['day_master', 'elements', 'ten_gods'],
    },
    year_overview: {
      paragraphs: [
        `2027년은 정미(丁未)의 해입니다. 하늘의 정(丁)은 불, 땅의 미(未)는 흙입니다. 내 일간 ${dm}에게 불은 ${KO_RELATION[fireRel]}, 흙은 ${KO_RELATION[earthRel]}입니다.`,
        `연간 기운이 ${KO_REL_SHORT[fireRel]}과 ${KO_REL_SHORT[earthRel]}으로 겹쳐 들어오는 만큼, 한 해의 중심에는 ${fireRel === 'officer' || earthRel === 'officer' ? '책임이 늘고 일정이 빡빡해지는 흐름' : fireRel === 'wealth' || earthRel === 'wealth' ? '손에 넣고 다루려는 일이 몰리는 흐름' : '드러내고 만들어 내는 흐름'}이 놓입니다. ${luckDirLine}`,
      ],
      evidence: ['day_master', 'luck'],
    },
    months_1_3: {
      paragraphs: seasonText('wood', 'fire', '1~3월은 겨울 끝에서 봄으로 넘어가는 구간', '이 시기에는 새로 벌이기보다 몸을 깨우고 계획을 정리하는 쪽이 맞습니다.'),
      evidence: ['elements'],
    },
    months_4_6: {
      paragraphs: seasonText('fire', 'earth', '4~6월은 봄에서 초여름으로 넘어가는 구간', '표현과 발표, 사람을 만나는 일이 늘어나는 때입니다. 에너지를 밖으로 쓰되 한 주에 한 번은 쉬어 가세요.'),
      evidence: ['elements'],
    },
    months_7_9: {
      paragraphs: seasonText('earth', 'metal', '7~9월은 한여름에서 초가을로 넘어가는 구간', '벌려 둔 일을 수습하고 정리하는 쪽이 남습니다. 새 약속보다 마무리에 힘을 주세요.'),
      evidence: ['elements'],
    },
    months_10_12: {
      paragraphs: seasonText('metal', 'water', '10~12월은 초가을에서 초겨울로 넘어가는 구간', '한 해를 돌아보며 내려놓을 것을 덜어 내는 때입니다. 배움을 하나 더하는 것도 이 구간에 잘 맞습니다.'),
      evidence: ['elements'],
    },
    opportunity: {
      paragraphs: [
        `내 일간 ${dm}에게 힘을 보태는 기운은 ${elName(resourceEl, 'ko')}입니다. 2027년에는 ${opportunityMonths}이 그 구간에 해당합니다.`,
        `중요한 면접, 계약, 발표는 이 달들 안에 배치하세요. ${strengthTip} 다만 기운이 좋은 달에도 준비 없는 확장은 피하고, 한 번에 하나씩 끝내는 쪽이 남습니다.`,
      ],
      evidence: ['elements', 'luck'],
    },
    caution: {
      paragraphs: [
        `내 일간 ${dm}을 누르는 기운은 ${elName(officerEl, 'ko')}입니다. 2027년에는 ${cautionMonths}이 그 구간입니다.`,
        `${cautionTip} 조심할 달이라고 해서 아무것도 하지 말라는 뜻은 아닙니다. 큰 결정은 미루고, 몸을 먼저 챙기고, 약속을 줄이면 무리 없이 지나갑니다.`,
      ],
      evidence: ['elements', 'day_master'],
    },
  };
  return sections;
}

// ============================================================================
// English
// ============================================================================

const EN_RELATION_SHORT: Record<Relation, string> = {
  same: 'the same current',
  resource: 'the current that feeds you',
  output: 'the current you send out',
  officer: 'the current that presses on you',
  wealth: 'the current you work to hold',
};

const EN_RELATION: Record<Relation, string> = {
  same: 'it doubles your own energy, so what you put your name on shows up clearly',
  resource: 'it feeds and backs you, bringing study, credentials and people who support you from behind',
  output: 'it is energy you spend outward, so making and expressing goes well as long as you pace yourself',
  officer: 'it adds responsibility and pressure, and you rise by choosing only the duties that are yours',
  wealth: 'it puts things in front of you to handle and earn, so take the opening and set the rules for keeping it',
};

const EN_MONTHS: Record<ElementKey, string> = {
  wood: 'February to April',
  fire: 'May to July',
  earth: 'the seasonal turns in April, July and October',
  metal: 'August to October',
  water: 'November to January',
};

function enSections(f: SampleFacts, p: SampleFacts | null): Record<string, SectionBody> {
  const dm = `the ${f.dmRoman} Day Master (${f.dmHanja})`;
  const strongName = elName(f.strongest, 'en').toLowerCase();
  const missingText = f.missing.length
    ? `No ${f.missing.map((e) => elName(e, 'en').toLowerCase()).join(' or ')} appears at all.`
    : 'All five elements are present.';
  const godLine = f.topGods.length
    ? `Among the ten gods, ${f.topGods.map((g) => `${g.copy.name} ${g.count}`).join(' and ')} stand out.`
    : '';
  const dpLine = `The day pillar is ${f.dpCopy.name} — ${f.dpCopy.line}`;

  const officerLine =
    f.officer > 0
      ? `With ${f.officer} officer star${f.officer > 1 ? 's' : ''}, you look for responsibility and courtesy first. You open up when the other person proves reliable, and steady action stays with you longer than words.`
      : 'With no officer star, you want a relationship that fits your own shape rather than a frame. When the two of you lean in different ways, small resentments gather easily.';
  const wealthLoveLine =
    f.wealth > 0
      ? `Your ${f.wealth} wealth star${f.wealth > 1 ? 's' : ''} mean you give generously to someone you like. Match your pace so you do not give everything first and burn out.`
      : 'With no wealth star, you move more when the other person comes toward you. Add a little more of your own initiative.';
  const peerLoveLine =
    f.peer > 0
      ? `${f.peer} peer star${f.peer > 1 ? 's' : ''} pull you toward easy, friend-like closeness. When stubbornness meets stubbornness, a beat of quiet before answering is the remedy.`
      : 'With no peer stars, you adapt to the other person’s shape. Say what you want out loud first.';

  const luckDirLine =
    f.luckDirection === 'forward'
      ? 'Your luck cycle runs forward, moving toward the next solar term. Energy comes when you move toward what is opening.'
      : 'Your luck cycle runs backward, turning inward toward the term behind you. Energy comes when you sort and refine what you already carry.';
  const firstCycle = f.cycles[0];
  const luckStartText =
    f.luckStartMonths > 0 ? `${f.luckStartYears} yr ${f.luckStartMonths} mo` : `${f.luckStartYears} yr`;

  const resourceEl = elementGenerating(f.dmElement);
  const officerEl = elementControlling(f.dmElement);
  const opportunityMonths = EN_MONTHS[resourceEl];
  const cautionMonths = EN_MONTHS[officerEl];
  const fireRel = relationOf('fire', f.dmElement);
  const earthRel = relationOf('earth', f.dmElement);

  const seasonText = (seasonEl: ElementKey, extraEl: ElementKey, seasonName: string, advice: string): string[] => {
    const a = f.counts[seasonEl];
    const b = f.counts[extraEl];
    return [
      `${seasonName}. ${elName(seasonEl, 'en')} and ${elName(extraEl, 'en')} both rise in this stretch. Your chart holds ${elName(seasonEl, 'en')} ${a} and ${elName(extraEl, 'en')} ${b}.`,
      `${advice}${a === 0 ? ` ${elAbsent(seasonEl, 'en')}` : ''}`,
    ];
  };

  const sections: Record<string, SectionBody> = {
    temperament: {
      paragraphs: [
        `${dm} leans toward ${f.dmCopy.epithet.toLowerCase()}. ${f.dmCopy.body[0]}`,
        `${f.dmCopy.body[1]}`,
        `Of the ${f.total} characters, ${strongName} is heaviest at ${f.strongestCount} (${f.strongestPct}%). ${missingText} ${elStrong(f.strongest, 'en')} ${godLine} ${dpLine}`,
      ],
      evidence: ['day_master', 'elements', 'ten_gods'],
    },
    love: {
      paragraphs: [
        `${officerLine} ${wealthLoveLine}`,
        `${peerLoveLine} In the elements, ${strongName} leads with ${f.strongestCount}. Because that grain speaks first in your relationships too, stay patient when the other person answers from a different one.`,
      ],
      evidence: ['ten_gods', 'elements'],
    },
    wealth: {
      paragraphs: [
        `You have ${f.wealth} wealth star${f.wealth === 1 ? '' : 's'}. ${f.jeongjae > 0 ? `Direct Wealth at ${f.jeongjae} suits earning steadily and keeping it.` : ''} ${f.pyeonjae > 0 ? `Indirect Wealth at ${f.pyeonjae} adds a feel for opportunities that move across a wide field.` : ''} ${f.wealth === 0 ? 'With no wealth star, money comes less in one wave than slowly through work already at hand. Plant the seed of the income first.' : ''} ${f.topGods[0] ? f.topGods[0].copy.line : ''}`,
        `${elStrong(f.strongest, 'en')} ${f.missing.length ? elAbsent(f.missing[0], 'en') : ''} The spring that supports your money is ${elName(resourceEl, 'en').toLowerCase()}, strongest in ${opportunityMonths} — put important moves there.`,
      ],
      evidence: ['ten_gods', 'elements'],
    },
    career: {
      paragraphs: [
        `The ten gods show where work heads: officer stars ${f.officer}, output stars ${f.output}, resource stars ${f.resource}. ${f.topGods.map((g) => g.copy.line).join(' ')}`,
        `Your ${f.dmCopy.title} Day Master works through ${f.dmCopy.keywords.join(', ').toLowerCase()}. ${luckDirLine} ${firstCycle ? `The first cycle, ${firstCycle.label} from about age ${firstCycle.startAge}, is ${EN_RELATION_SHORT[firstCycle.relation]} — work that matches ${elName(firstCycle.element, 'en').toLowerCase()} energy lasts longest in this stretch.` : ''}`,
      ],
      evidence: ['ten_gods', 'day_master', 'luck'],
    },
    luck_10y: {
      paragraphs: [
        `${luckDirLine} The cycle begins around ${luckStartText} and changes every ten years.`,
        ...f.cycles.map(
          (c) =>
            `Ages ${c.startAge}–${c.endAge}: ${c.label} brings in ${elName(c.element, 'en').toLowerCase()} — ${EN_RELATION_SHORT[c.relation]}. ${EN_RELATION[c.relation]}.`,
        ),
      ],
      evidence: ['luck', 'day_master'],
    },
    chemistry: p
      ? {
          paragraphs: [
            `The two Day Masters are ${f.dmHanja} (${elName(f.dmElement, 'en')}) and ${p.dmHanja} (${elName(p.dmElement, 'en')}). ${elName(f.dmElement, 'en')} is ${EN_RELATION_SHORT[relationOf(f.dmElement, p.dmElement)]} to ${elName(p.dmElement, 'en')}, and the attraction starts from ${EN_RELATION_SHORT[relationOf(p.dmElement, f.dmElement)]}.`,
            `By element, your chart is heaviest in ${elName(f.strongest, 'en')} (${f.strongestCount}) and theirs in ${elName(p.strongest, 'en')} (${p.strongestCount}), so your weight sits in different places. ${f.missing.length ? `What you lack — ${f.missing.map((e) => elName(e, 'en').toLowerCase()).join(' and ')} — they carry (${f.missing.map((e) => p.counts[e]).join(', ')}), so you fill in for each other.` : 'Both charts hold all five elements and tend to take on each other’s grain.'} Among the ten gods, your centre is ${f.topGods.map((g) => `${g.copy.name} ${g.count}`).join(', ')} and theirs is ${p.topGods.map((g) => `${g.copy.name} ${p.gods[g.key]}`).join(', ')}.`,
          ],
          evidence: ['day_master', 'elements', 'ten_gods'],
        }
      : {
          paragraphs: [
            'No partner chart came with this reading, so this section reads only what your own chart says about relationships.',
            `As ${dm}, you step into relationships from ${EN_RELATION_SHORT[relationOf(f.dmElement, f.dmElement)]}. ${f.dpCopy.name} — ${f.dpCopy.line}`,
          ],
          evidence: ['day_master', 'elements'],
        },
    conflict: p
      ? {
          paragraphs: [
            `Friction starts because ${elName(p.dmElement, 'en')} is ${EN_RELATION_SHORT[relationOf(p.dmElement, f.dmElement)]} to ${elName(f.dmElement, 'en')}. ${EN_RELATION[relationOf(p.dmElement, f.dmElement)]} — the same event makes one person push their way and the other hold their own tempo.`,
            `Their chart is heaviest in ${elName(p.strongest, 'en')} (${p.strongestCount}); yours in ${elName(f.strongest, 'en')} (${f.strongestCount}). ${p.strongest === f.strongest ? 'The same element doubles, so two stubborn answers meet and yielding comes late. Do not leave decisions open — agree who closes each one.' : 'Different elements set each other off, so practise not reading their tone through your own standard.'}`,
          ],
          evidence: ['day_master', 'elements'],
        }
      : {
          paragraphs: [
            'Without a partner chart, the clash between two people is not covered here.',
            `Within your own chart, the tension between ${elName(f.strongest, 'en')} (${f.strongestCount}) and ${f.missing.length ? `the missing ${elName(f.missing[0], 'en').toLowerCase()}` : 'the evenly spread elements'} repeats as a theme in relationships.`,
          ],
          evidence: ['elements'],
        },
    tips: {
      paragraphs: ['Three suggestions for keeping the two of you steady over time.'],
      bullets: [
        `When you, the ${f.dmCopy.title}, are tired, your words thin out. Read quiet as recharging, not as rejection.`,
        `Where your elements differ (${elName(f.strongest, 'en')} and ${p ? elName(p.strongest, 'en') : elName(elementControlling(f.dmElement), 'en')}), move together regularly to ease the friction.`,
        'When a decision is postponed, agree to bring it back within a day so nothing gathers underneath.',
      ],
      evidence: ['day_master', 'elements', 'ten_gods'],
    },
    year_overview: {
      paragraphs: [
        '2027 is the year of Jeongmi (丁未) — Fire in the sky, Earth on the ground. For your Day Master, Fire is the kind of current that is ' + EN_RELATION_SHORT[fireRel] + ', and Earth is ' + EN_RELATION_SHORT[earthRel] + '.',
        `Both currents arrive together through the year, so the centre of 2027 is ${fireRel === 'officer' || earthRel === 'officer' ? 'more responsibility and a tighter calendar' : fireRel === 'wealth' || earthRel === 'wealth' ? 'things to take hold of and handle' : 'showing up and making things'}. ${luckDirLine}`,
      ],
      evidence: ['day_master', 'luck'],
    },
    months_1_3: {
      paragraphs: seasonText('wood', 'fire', 'January to March moves from late winter into spring', 'Wake the body and tidy the plan rather than starting something new.'),
      evidence: ['elements'],
    },
    months_4_6: {
      paragraphs: seasonText('fire', 'earth', 'April to June moves from spring into early summer', 'Expression, talks and meeting people increase. Spend outward, but rest once a week.'),
      evidence: ['elements'],
    },
    months_7_9: {
      paragraphs: seasonText('earth', 'metal', 'July to September moves from high summer into early autumn', 'Finishing what you opened is what stays. Put weight on closing, not on new promises.'),
      evidence: ['elements'],
    },
    months_10_12: {
      paragraphs: seasonText('metal', 'water', 'October to December moves from autumn into early winter', 'Look back over the year and set down what is done. Adding one course of study also fits this stretch.'),
      evidence: ['elements'],
    },
    opportunity: {
      paragraphs: [
        `The element that backs your Day Master is ${elName(resourceEl, 'en')}, strongest in ${opportunityMonths}.`,
        `Place important interviews, contracts and launches inside those months. Even in a strong month, avoid expanding without preparation and finish one thing before opening the next.`,
      ],
      evidence: ['elements', 'luck'],
    },
    caution: {
      paragraphs: [
        `The element that presses on your Day Master is ${elName(officerEl, 'en')}, strongest in ${cautionMonths}.`,
        'A caution month does not mean doing nothing. Postpone the big decision, look after your body first and say no to extra commitments — the month passes without strain.',
      ],
      evidence: ['elements', 'day_master'],
    },
  };
  return sections;
}

// ============================================================================
// Japanese
// ============================================================================

const JA_RELATION_SHORT: Record<Relation, string> = {
  same: '同じ気',
  resource: '自分を支える気',
  output: '自分が外へ出す気',
  officer: '自分を押さえる気',
  wealth: '自分が手に取る気',
};

const JA_RELATION: Record<Relation, string> = {
  same: '自分の気がそのまま重なって表れる時期です。自分の名で押し出したいことを選ぶとよいでしょう。',
  resource: '自分を支える気が入り、学びや資格、後ろで助けてくれる人が付く時期です。',
  output: '自分の気を外へ使う時期です。作ること、表現することが進みますが、使いすぎないよう分けて使ってください。',
  officer: '責任と圧が増える時期です。耐えるより、基準を決めて引き受けるものだけを選ぶと、かえって立場が上がります。',
  wealth: '自分が扱い、手に入れるものが目に入る時期です。機会を取りますが、守るための規則も一緒に決めてください。',
};

const JA_MONTHS: Record<ElementKey, string> = {
  wood: '2〜4月',
  fire: '5〜7月',
  earth: '4月・7月・10月の季節の変わり目',
  metal: '8〜10月',
  water: '11月〜1月',
};

function jaSections(f: SampleFacts, p: SampleFacts | null): Record<string, SectionBody> {
  const dm = `${f.dmHanja}（${f.dmJa}）`;
  const strongName = elName(f.strongest, 'ja');
  const missingText = f.missing.length
    ? `${f.missing.map((e) => elName(e, 'ja')).join('・')}の気が一つもありません。`
    : '五行は五つともそろっています。';
  const godLine = f.topGods.length
    ? `通変星では${f.topGods.map((g) => `${g.copy.name}${g.count}個`).join('、')}が目立ちます。`
    : '';
  const dpLine = `日柱は${f.dpCopy.name} — ${f.dpCopy.line}`;

  const officerLine =
    f.officer > 0
      ? `官星が${f.officer}個あるので、関係では責任と礼儀を先に見ます。相手が信頼を示したときに心が開き、言葉より続く行動が長く残ります。`
      : '官星がなく、関係を枠に当てはめるより楽な間柄を求めます。頼り方が違うと、さみしさがたまりやすいです。';
  const wealthLoveLine =
    f.wealth > 0
      ? `財星が${f.wealth}個あり、好きな人には惜しまず使うほうです。先に全部出して疲れないよう、速さを合わせてください。`
      : '財星がなく、自分から踏み込むより相手が近づいてきたときに心が動きます。表現をもう少し足してみてください。';
  const peerLoveLine =
    f.peer > 0
      ? `比肩・劫財が${f.peer}個あり、友だちのように気楽な間柄に惹かれます。頑固さがぶつかったときは、一拍おく会話が薬になります。`
      : '比肩・劫財がなく、相手の形に合わせやすいです。望みは言葉にして先に伝えてください。';

  const luckDirLine =
    f.luckDirection === 'forward'
      ? '大運は順行で、次の節気へ向かって前に流れます。新しく開くほうへ動くときに力が乗ります。'
      : '大運は逆行で、過ぎた節気を振り返り内へ流れます。身につけてきたものを整え、磨くときに力が乗ります。';
  const firstCycle = f.cycles[0];
  const luckStartText =
    f.luckStartMonths > 0 ? `${f.luckStartYears}歳${f.luckStartMonths}か月` : `${f.luckStartYears}歳`;

  const resourceEl = elementGenerating(f.dmElement);
  const officerEl = elementControlling(f.dmElement);
  const opportunityMonths = JA_MONTHS[resourceEl];
  const cautionMonths = JA_MONTHS[officerEl];
  const fireRel = relationOf('fire', f.dmElement);
  const earthRel = relationOf('earth', f.dmElement);

  const seasonText = (seasonEl: ElementKey, extraEl: ElementKey, seasonName: string, advice: string): string[] => {
    const a = f.counts[seasonEl];
    const b = f.counts[extraEl];
    return [
      `${seasonName}です。この区切りは${elName(seasonEl, 'ja')}の気と${elName(extraEl, 'ja')}の気が一緒に上がります。自分の命式には${elName(seasonEl, 'ja')}${a}個、${elName(extraEl, 'ja')}${b}個があります。`,
      `${advice}${a === 0 ? ` ${elAbsent(seasonEl, 'ja')}` : ''}`,
    ];
  };

  const sections: Record<string, SectionBody> = {
    temperament: {
      paragraphs: [
        `${dm}の日干は「${f.dmCopy.epithet}」のほうへ傾きます。${f.dmCopy.body[0]}`,
        `${f.dmCopy.body[1]}`,
        `五行は全${f.total}文字のうち${strongName}が${f.strongestCount}個（${f.strongestPct}%）で最も重く、${missingText} ${elStrong(f.strongest, 'ja')} ${godLine} ${dpLine}`,
      ],
      evidence: ['day_master', 'elements', 'ten_gods'],
    },
    love: {
      paragraphs: [
        `${officerLine} ${wealthLoveLine}`,
        `${peerLoveLine} 五行では${strongName}の気が${f.strongestCount}個で最も大きいです。${elName(f.strongest, 'ja')}のほうに気が寄っているぶん、関係でもこの形が先に出ます。相手が違う形で返してきても、焦らないほうがよいでしょう。`,
      ],
      evidence: ['ten_gods', 'elements'],
    },
    wealth: {
      paragraphs: [
        `財星は${f.wealth}個です。${f.jeongjae > 0 ? `正財が${f.jeongjae}個あり、こつこつ稼いで守る形が体に合います。` : ''} ${f.pyeonjae > 0 ? `偏財が${f.pyeonjae}個あり、機会が広く巡るほうにも目が向きます。` : ''} ${f.wealth === 0 ? '財星がなく、お金は一度に大きく入るより、手に馴染んだ仕事からゆっくり積み上がる流れです。稼ぎの種を先にまいてください。' : ''} ${f.topGods[0] ? f.topGods[0].copy.line : ''}`,
        `${elStrong(f.strongest, 'ja')} ${f.missing.length ? elAbsent(f.missing[0], 'ja') : ''} お金を後押しするのは${elName(resourceEl, 'ja')}の気で、${opportunityMonths}に強まります。大事な動きはその時期に置いてください。`,
      ],
      evidence: ['ten_gods', 'elements'],
    },
    career: {
      paragraphs: [
        `仕事の向かう先は通変星の並びがまず教えてくれます。官星${f.officer}個、食傷${f.output}個、印星${f.resource}個です。${f.topGods.map((g) => g.copy.line).join(' ')}`,
        `${f.dmCopy.title}の日干は「${f.dmCopy.keywords.join('・')}」の形で働きます。${luckDirLine} ${firstCycle ? `${firstCycle.startAge}歳ごろ入る最初の大運${firstCycle.label}は${JA_RELATION_SHORT[firstCycle.relation]}なので、この時期の仕事選びは${elName(firstCycle.element, 'ja')}の気が強い分野と重なると長続きします。` : ''}`,
      ],
      evidence: ['ten_gods', 'day_master', 'luck'],
    },
    luck_10y: {
      paragraphs: [
        `${luckDirLine} 大運は${luckStartText}ごろ始まり、10年ごとに変わります。`,
        ...f.cycles.map(
          (c) =>
            `${c.startAge}〜${c.endAge}歳の${c.label}大運は${elName(c.element, 'ja')}の気が入る区切りです。${JA_RELATION_SHORT[c.relation]} — ${JA_RELATION[c.relation]}`,
        ),
      ],
      evidence: ['luck', 'day_master'],
    },
    chemistry: p
      ? {
          paragraphs: [
            `二人の日干は${f.dmHanja}（${elName(f.dmElement, 'ja')}）と${p.dmHanja}（${elName(p.dmElement, 'ja')}）です。${elName(f.dmElement, 'ja')}は${elName(p.dmElement, 'ja')}にとって${JA_RELATION_SHORT[relationOf(f.dmElement, p.dmElement)]}で、惹かれ合いは${JA_RELATION_SHORT[relationOf(p.dmElement, f.dmElement)]}から先に生まれます。`,
            `五行を見比べると、自分の命式は${elName(f.strongest, 'ja')}${f.strongestCount}個、相手は${elName(p.strongest, 'ja')}${p.strongestCount}個で、重みの中心が違います。${f.missing.length ? `自分にない${f.missing.map((e) => elName(e, 'ja')).join('・')}の気を相手が${f.missing.map((e) => p.counts[e]).join('・')}個持っていて、お互いに足りないところを補い合う間柄です。` : 'どちらも五行がそろっており、互いの形に似ていきやすいです。'} 通変星は自分が${f.topGods.map((g) => `${g.copy.name}${g.count}個`).join('、')}、相手が${p.topGods.map((g) => `${g.copy.name}${p.gods[g.key]}個`).join('、')}を中心にしています。`,
          ],
          evidence: ['day_master', 'elements', 'ten_gods'],
        }
      : {
          paragraphs: [
            '相手の命式が一緒に入っていないため、自分の命式から見える関係の形だけを読みます。',
            `${dm}の日干は、関係の中で${JA_RELATION_SHORT[relationOf(f.dmElement, f.dmElement)]}として出ます。${f.dpCopy.name} — ${f.dpCopy.line}`,
          ],
          evidence: ['day_master', 'elements'],
        },
    conflict: p
      ? {
          paragraphs: [
            `ぶつかりやすい点は、${elName(p.dmElement, 'ja')}が${elName(f.dmElement, 'ja')}にとって${JA_RELATION_SHORT[relationOf(p.dmElement, f.dmElement)]}であるところから始まります。${JA_RELATION[relationOf(p.dmElement, f.dmElement)]} 同じ出来事でも、相手は自分のやり方で押し、自分は自分の速さを守ろうとします。`,
            `相手の命式は${elName(p.strongest, 'ja')}が${p.strongestCount}個で最も多く、自分の${elName(f.strongest, 'ja')}${f.strongestCount}個と比べると、${p.strongest === f.strongest ? '同じ気が重なって頑固さがぶつかると譲るのが遅れます。決めることを先延ばしにせず、どちらが締めるかを決めておきましょう。' : '違う気が互いを刺激し合うので、相手の言い方を自分の基準で解釈しない練習が要ります。'}`,
          ],
          evidence: ['day_master', 'elements'],
        }
      : {
          paragraphs: [
            '相手の命式がないため、二人の間のぶつかりは扱いません。',
            `自分の命式の中では、${elName(f.strongest, 'ja')}${f.strongestCount}個と${f.missing.length ? `欠けている${elName(f.missing[0], 'ja')}` : 'そろった五行'}の間の緊張が、関係で繰り返す主題として現れます。`,
          ],
          evidence: ['elements'],
        },
    tips: {
      paragraphs: ['二人が長く続くために、次の三つを提案します。'],
      bullets: [
        `${f.dmCopy.title}の自分が疲れると、言葉が減ります。静かさを拒絶ではなく充電と読んでください。`,
        `違う五行（${elName(f.strongest, 'ja')}・${p ? elName(p.strongest, 'ja') : elName(elementControlling(f.dmElement), 'ja')}）が交わる点は、定期的に一緒に体を動かすことでほぐれます。`,
        '決めることを先延ばしにするときは、一日以内にまた出す約束を決めておくと、さみしさが積み上がりません。',
      ],
      evidence: ['day_master', 'elements', 'ten_gods'],
    },
    year_overview: {
      paragraphs: [
        `2027年は丁未（ひのと・ひつじ）の年です。天の丁は火、地の未は土です。自分の日干${dm}にとって、火は${JA_RELATION_SHORT[fireRel]}、土は${JA_RELATION_SHORT[earthRel]}になります。`,
        `年の気が${JA_RELATION_SHORT[fireRel]}と${JA_RELATION_SHORT[earthRel]}として重なって入るため、一年の中心には${fireRel === 'officer' || earthRel === 'officer' ? '責任が増して予定が詰まる流れ' : fireRel === 'wealth' || earthRel === 'wealth' ? '手に入れて扱うことが集まる流れ' : '表に出して作り出す流れ'}が置かれます。${luckDirLine}`,
      ],
      evidence: ['day_master', 'luck'],
    },
    months_1_3: {
      paragraphs: seasonText('wood', 'fire', '1〜3月は冬の終わりから春へ移る区切り', 'この時期は新しく始めるより、体を起こして計画を整えるほうが合います。'),
      evidence: ['elements'],
    },
    months_4_6: {
      paragraphs: seasonText('fire', 'earth', '4〜6月は春から初夏へ移る区切り', '表現や発表、人に会うことが増えるときです。外へ使いつつ、週に一度は休んでください。'),
      evidence: ['elements'],
    },
    months_7_9: {
      paragraphs: seasonText('earth', 'metal', '7〜9月は盛夏から初秋へ移る区切り', '広げたものを収めて整えるほうが残ります。新しい約束より仕上げに力を置いてください。'),
      evidence: ['elements'],
    },
    months_10_12: {
      paragraphs: seasonText('metal', 'water', '10〜12月は秋から初冬へ移る区切り', '一年を振り返り手放すものを減らすときです。学びを一つ足すのもこの区切りに合います。'),
      evidence: ['elements'],
    },
    opportunity: {
      paragraphs: [
        `自分の日干${dm}を支える気は${elName(resourceEl, 'ja')}です。2027年では${opportunityMonths}がその区切りにあたります。`,
        `大事な面接や契約、発表はこの月の中に置いてください。気がよい月でも準備のない拡大は避け、一度に一つずつ終えるほうが残ります。`,
      ],
      evidence: ['elements', 'luck'],
    },
    caution: {
      paragraphs: [
        `自分の日干${dm}を押さえる気は${elName(officerEl, 'ja')}です。2027年では${cautionMonths}がその区切りです。`,
        '気をつけたい月でも、何もしないという意味ではありません。大きな決断は延ばし、体を先に整え、約束を減らせば無理なく過ぎます。',
      ],
      evidence: ['elements', 'day_master'],
    },
  };
  return sections;
}

// ============================================================================
// Assembly
// ============================================================================

function sampleTitle(f: SampleFacts, p: SampleFacts | null, productId: ProductId, lang: Lang): { title: string; oneLine: string; summary: string } {
  const fireRel = relationOf('fire', f.dmElement);
  const earthRel = relationOf('earth', f.dmElement);
  const resourceEl = elementGenerating(f.dmElement);

  if (lang === 'ko') {
    switch (productId) {
      case 'newyear2027':
        return {
          title: `${f.dmHanja}(${f.dmKo}) 일간으로 읽는 2027년`,
          oneLine: `불과 흙이 함께 들어오는 해 — ${f.dmCopy.keywords[0]}을 밀 실은 ${KO_MONTHS[resourceEl]}이 핵심입니다.`,
          summary: `2027년 정미(丁未)는 불과 흙이 겹치는 해입니다. ${f.dmHanja} 일간에게 불은 ${KO_REL_SHORT[fireRel]}, 흙은 ${KO_REL_SHORT[earthRel]}으로 들어옵니다. 기운이 실리는 달에 중요한 일을 배치하고, 누르는 기운이 드는 달에는 몸을 먼저 챙기세요.`,
        };
      case 'couple':
        return {
          title: `두 사주 사이 — ${f.dmCopy.title}와 ${p ? p.dmCopy.title : '상대'}`,
          oneLine: `${f.dmHanja}와 ${p ? p.dmHanja : '—'}의 관계로 보는 케미와 부딪히는 지점.`,
          summary: `두 사람의 일간 ${f.dmHanja}과 ${p ? p.dmHanja : '—'}을 나란히 놓고 오행의 무게와 십신의 구성을 견줬습니다. 끌림이 먼저 생기는 자리와, 같은 상황에서 서로 다르게 반응하는 지점을 함께 담았습니다.`,
        };
      case 'bundle':
        return {
          title: `${f.dmCopy.title}의 10년, 그리고 2027년`,
          oneLine: '종합 리포트 다섯 편과 2027년의 흐름을 한 권에 담았습니다.',
          summary: `${f.dmHanja} 일간 — ${f.dmCopy.title}. ${f.dmCopy.epithet}. 타고난 기질부터 연애·재물·커리어, 대운의 흐름을 지나 2027년의 달별 흐름까지 이어서 읽습니다.`,
        };
      case 'full':
      default:
        return {
          title: `${f.dmCopy.title} — ${f.dpCopy.name}`,
          oneLine: `${f.dmCopy.epithet}, ${f.dmCopy.keywords.join('·')}의 결로 서는 사주입니다.`,
          summary: `${f.dmHanja}(${f.dmKo}) 일간은 ${f.dmCopy.epithet} 쪽으로 기웁니다. 오행은 ${elName(f.strongest, 'ko')} ${f.strongestCount}개로 가장 무겁고 ${f.missing.length ? `${f.missing.map((e) => elName(e, 'ko')).join('·')} 기운이 비어 있습니다` : '다섯 기운이 고루 있습니다'}. 성향부터 연애·재물·커리어, 10년 대운까지 한 흐름으로 읽습니다.`,
        };
    }
  }

  if (lang === 'en') {
    switch (productId) {
      case 'newyear2027':
        return {
          title: `2027, read through the ${f.dmRoman} Day Master`,
          oneLine: `A year of Fire and Earth — ${EN_MONTHS[resourceEl]} carry the momentum.`,
          summary: `2027 is Jeongmi (丁未), Fire over Earth. For the ${f.dmRoman} Day Master, Fire arrives as ${EN_RELATION_SHORT[fireRel]} and Earth as ${EN_RELATION_SHORT[earthRel]}. Put important moves in the months with support, and look after your body in the ones that press.`,
        };
      case 'couple':
        return {
          title: `${f.dmCopy.title} and ${p ? p.dmCopy.title : 'the other'}`,
          oneLine: `Chemistry and friction, read from the two Day Masters and their elements.`,
          summary: `Two charts laid side by side: ${f.dmHanja} and ${p ? p.dmHanja : '—'} compared by element weight and ten-god makeup. Where the attraction starts, and where the same moment meets two different reactions.`,
        };
      case 'bundle':
        return {
          title: `${f.dmCopy.title}: the next decade and 2027`,
          oneLine: 'Five Full Saju Report sections and the 2027 year ahead in one volume.',
          summary: `The ${f.dmRoman} Day Master — ${f.dmCopy.title}, ${f.dmCopy.epithet.toLowerCase()}. From temperament through love, wealth, career and the luck cycle, on into the month-by-month shape of 2027.`,
        };
      case 'full':
      default:
        return {
          title: `${f.dmCopy.title} — ${f.dpCopy.name}`,
          oneLine: `${f.dmCopy.epithet}, standing on ${f.dmCopy.keywords.join(', ').toLowerCase()}.`,
          summary: `The ${f.dmHanja} (${f.dmRoman}) Day Master leans toward ${f.dmCopy.epithet.toLowerCase()}. ${elName(f.strongest, 'en')} is heaviest at ${f.strongestCount}${f.missing.length ? `, with no ${f.missing.map((e) => elName(e, 'en').toLowerCase()).join(' or ')} in the chart` : ', with all five elements present'}. One line from temperament through love, wealth, career and the ten-year luck cycle.`,
        };
    }
  }

  switch (productId) {
    case 'newyear2027':
      return {
        title: `${f.dmHanja}の日干で読む2027年`,
        oneLine: `火と土が一緒に入る年 — ${JA_MONTHS[resourceEl]}が要になります。`,
        summary: `2027年は丁未（ひのと・ひつじ）で、火と土が重なる年です。${f.dmHanja}の日干にとって火は${JA_RELATION_SHORT[fireRel]}、土は${JA_RELATION_SHORT[earthRel]}として入ります。気が乗る月に大事なことを置き、押さえる気の月には体を先に整えてください。`,
      };
    case 'couple':
      return {
        title: `二人の命式 — ${f.dmCopy.title}と${p ? p.dmCopy.title : '相手'}`,
        oneLine: `${f.dmHanja}と${p ? p.dmHanja : '—'}の関係から見る相性とぶつかる点。`,
        summary: `二人の日干${f.dmHanja}と${p ? p.dmHanja : '—'}を並べ、五行の重さと通変星の構成を見比べました。惹かれ合いが先に生まれる場所と、同じ場面で互いに違う反応をする点をあわせて入れています。`,
      };
    case 'bundle':
      return {
        title: `${f.dmCopy.title}の10年、そして2027年`,
        oneLine: '総合レポート五編と2027年の流れを一冊にまとめました。',
        summary: `${f.dmHanja}の日干 — ${f.dmCopy.title}。${f.dmCopy.epithet}。生まれ持った気質から恋愛・お金・仕事、大運の流れを通り、2027年の月ごとの流れまで続けて読みます。`,
      };
    case 'full':
    default:
      return {
        title: `${f.dmCopy.title} — ${f.dpCopy.name}`,
        oneLine: `${f.dmCopy.epithet}、${f.dmCopy.keywords.join('・')}の形で立つ命式です。`,
        summary: `${f.dmHanja}（${f.dmJa}）の日干は「${f.dmCopy.epithet}」のほうへ傾きます。五行は${elName(f.strongest, 'ja')}が${f.strongestCount}個で最も重く、${f.missing.length ? `${f.missing.map((e) => elName(e, 'ja')).join('・')}の気が欠けています` : '五つの気がそろっています'}。気質から恋愛・お金・仕事、10年の大運まで一つの流れで読みます。`,
      };
  }
}

function buildPoints(f: SampleFacts, lang: Lang, kind: 'strengths' | 'cautions'): ReportPoint[] {
  const dmEvidence: EvidenceTag[] = ['day_master'];
  const items: ReportPoint[] =
    kind === 'strengths'
      ? f.dmCopy.strengths.map((text) => ({ text, evidence: dmEvidence }))
      : f.dmCopy.watch.map((text) => ({ text, evidence: dmEvidence }));

  if (kind === 'strengths') {
    const extra: ReportPoint =
      lang === 'ko'
        ? { text: `${elName(f.strongest, 'ko')} ${f.strongestCount}개의 기운이 ${f.strongestPct}%로 가장 무겁게 자리해, 이 결이 필요한 자리에서 존재감이 분명해집니다.`, evidence: ['elements'] }
        : lang === 'en'
          ? { text: `${elName(f.strongest, 'en')} at ${f.strongestCount} (${f.strongestPct}%) is the heaviest current — your presence is clearest wherever that grain is needed.`, evidence: ['elements'] }
          : { text: `${elName(f.strongest, 'ja')}の気が${f.strongestCount}個（${f.strongestPct}%）で最も重く、その形が求められる場で存在感がはっきりします。`, evidence: ['elements'] };
    items.push(extra);
    if (f.topGods[0]) {
      const g = f.topGods[0];
      items.push({
        text:
          lang === 'ko'
            ? `${g.copy.name} ${g.count}개의 결이 움직일 때 판단이 또렷해집니다. ${g.copy.line}`
            : lang === 'en'
              ? `Decisions sharpen when the ${g.copy.name} grain (${g.count}) is at work. ${g.copy.line}`
              : `${g.copy.name}${g.count}個の形が働くとき、判断がはっきりします。${g.copy.line}`,
        evidence: ['ten_gods'],
      });
    }
  } else {
    const extra: ReportPoint = f.missing.length
      ? lang === 'ko'
        ? { text: `${elName(f.missing[0], 'ko')} 기운이 비어 있어, 그 결을 의식적으로 곁에 두지 않으면 한쪽으로 기울기 쉽습니다.`, evidence: ['elements'] }
        : lang === 'en'
          ? { text: `With ${elName(f.missing[0], 'en').toLowerCase()} missing, things tip to one side unless you keep that grain near you on purpose.`, evidence: ['elements'] }
          : { text: `${elName(f.missing[0], 'ja')}の気が欠けているので、その形を意識してそばに置かないと片方に傾きやすいです。`, evidence: ['elements'] }
      : lang === 'ko'
        ? { text: `${elName(f.strongest, 'ko')} ${f.strongestCount}개의 기운이 강해, 이 결이 지나칠 때 고집이나 서두름으로 드러납니다.`, evidence: ['elements'] }
        : lang === 'en'
          ? { text: `${elName(f.strongest, 'en')} at ${f.strongestCount} is strong; when it overruns, it shows as stubbornness or haste.`, evidence: ['elements'] }
          : { text: `${elName(f.strongest, 'ja')}${f.strongestCount}個の気が強く、行きすぎると頑固さや焦りとして出ます。`, evidence: ['elements'] };
    items.push(extra);
    if (f.cycles.length > 0) {
      const c = f.cycles[0];
      items.push({
        text:
          lang === 'ko'
            ? `${c.startAge}세 무렵 ${c.label} 대운이 들어오면 ${elName(c.element, 'ko')} 기운이 더해집니다. 이때부터는 ${KO_LUCK_REL[c.relation]}`
            : lang === 'en'
              ? `Around age ${c.startAge}, the ${c.label} cycle brings ${elName(c.element, 'en').toLowerCase()} in — ${EN_RELATION[c.relation]}.`
              : `${c.startAge}歳ごろ${c.label}大運が入ると${elName(c.element, 'ja')}の気が加わります。この時期からは${JA_RELATION[c.relation]}`,
        evidence: ['luck'],
      });
    }
  }
  return items.slice(0, kind === 'strengths' ? 5 : 4);
}

function buildKeywords(f: SampleFacts, lang: Lang): string[] {
  const kws = [...f.dmCopy.keywords];
  const add = (s: string): void => {
    if (kws.length < 7 && !kws.includes(s)) kws.push(s);
  };
  if (f.topGods[0]) add(f.topGods[0].copy.name);
  add(elName(f.strongest, lang));
  if (f.missing[0]) add(elName(f.missing[0], lang));
  if (kws.length < 3) add(f.dpCopy.name);
  return kws.slice(0, 7);
}

/** Builds a complete sample report content object for the given product and language. */
export function buildSampleReport(
  chartPayload: SanitizedChartPayload,
  partnerPayload: SanitizedChartPayload | null,
  productId: ProductId,
  lang: Lang,
): ReportContent {
  const f = computeFacts(chartPayload, lang);
  const p = productId === 'couple' ? computeFacts(partnerPayload ?? partnerSamplePayload(), lang) : null;
  if (p) f.partner = p;

  const bodies =
    lang === 'ko' ? koSections(f, p) : lang === 'en' ? enSections(f, p) : jaSections(f, p);
  const ids = PRODUCT_SECTIONS[productId];
  const sections: ReportSection[] = ids.map((id) => {
    const body = bodies[id];
    const section: ReportSection = {
      id,
      title: SECTION_TITLES[lang][id] ?? id,
      paragraphs: body.paragraphs,
      evidence: body.evidence,
    };
    if (body.bullets && body.bullets.length > 0) section.bullets = body.bullets;
    return section;
  });

  const { title, oneLine, summary } = sampleTitle(f, p, productId, lang);
  return {
    schemaVersion: REPORT_SCHEMA_VERSION,
    productId,
    lang,
    title,
    oneLine,
    summary,
    sections,
    strengths: buildPoints(f, lang, 'strengths'),
    cautions: buildPoints(f, lang, 'cautions'),
    keywords: buildKeywords(f, lang),
  };
}

// ============================================================================
// Sample follow-up answers (deterministic, on-device — no server call)
// ============================================================================

type Topic = 'love' | 'money' | 'work' | 'year' | 'energy' | 'general';

function classifyQuestion(question: string): Topic {
  const q = question.toLowerCase();
  if (/연애|사랑|결혼|인연|배우자|궁합|좋아하|love|relationship|marriage|partner|dating|恋|愛|結婚|相性|好き/.test(q)) return 'love';
  if (/돈|재물|금전|수입|투자|주식|월급|벌|부업|money|wealth|salary|invest|income|金|お金|財|収入|投資/.test(q)) return 'money';
  if (/일|직장|커리어|사업|이직|취업|진로|work|career|job|business|仕事|転職|キャリア|職場/.test(q)) return 'work';
  if (/2027|올해|내년|신년|한 해|year|next year|今年|来年|運勢|一年/.test(q)) return 'year';
  if (/건강|피로|컨디션|잠|체력|health|sleep|energy|tired|健康|体調|疲れ/.test(q)) return 'energy';
  return 'general';
}

/** Builds a canned but chart-specific sample answer for the preview follow-up panel. */
export function buildSampleFollowup(question: string, chartPayload: SanitizedChartPayload, lang: Lang): FollowupAnswer {
  const f = computeFacts(chartPayload, lang);
  const topic = classifyQuestion(question);
  const resourceEl = elementGenerating(f.dmElement);
  const officerEl = elementControlling(f.dmElement);

  const evidenceByTopic: Record<Topic, EvidenceTag[]> = {
    love: ['ten_gods', 'elements'],
    money: ['ten_gods', 'elements'],
    work: ['ten_gods', 'luck'],
    year: ['day_master', 'luck'],
    energy: ['elements', 'day_master'],
    general: ['day_master', 'elements'],
  };

  if (lang === 'ko') {
    const ko: Record<Topic, string[]> = {
      love: [
        `${f.dmHanja}(${f.dmKo}) 일간은 관계에서 ${f.officer > 0 ? '관성의 결대로 책임과 예의를 먼저 봅니다' : '틀에 맞추기보다 편안한 거리를 먼저 느낍니다'}. 상대가 꾸준히 신뢰를 보여 줄 때 마음이 열리고, 말보다 행동이 오래 남아요.`,
        f.wealth > 0
          ? `재성이 ${f.wealth}개 있어 좋아하는 사람에게 아낌없이 쓰는 쪽입니다. 먼저 다 주고 지치지 않도록 내 몫도 남겨 두세요. ${elName(f.strongest, 'ko')} 기운이 ${f.strongestCount}개로 강해 감정이 앞설 때는 하루 묵혀 말하는 게 약이 됩니다.`
          : `재성이 없어 상대가 다가와 줄 때 마음이 움직입니다. 원하는 것을 한 문장으로 먼저 말해 보세요. ${elName(f.strongest, 'ko')} 기운이 ${f.strongestCount}개라 내 결이 앞서는 만큼 상대의 속도를 기다려 주면 좋아요.`,
      ],
      money: [
        `재성은 ${f.wealth}개입니다. ${f.jeongjae > 0 ? `정재가 ${f.jeongjae}개라 꾸준히 벌어 지키는 방식이 몸에 맞습니다.` : ''} ${f.pyeonjae > 0 ? `편재가 ${f.pyeonjae}개라 기회가 넓게 오가는 쪽도 함께 봅니다.` : ''} ${f.wealth === 0 ? '재성이 없어 돈은 손에 익은 일에서 천천히 쌓입니다. 씨앗을 먼저 심는 쪽이 맞아요.' : ''}`,
        `${KO_MONEY_TIP[f.strongest]} ${f.output > 0 ? `식신·상관이 ${f.output}개라 재주를 돈으로 바꾸는 길이 있습니다. ` : ''}${elName(resourceEl, 'ko')} 기운이 드는 ${KO_MONTHS[resourceEl]}에 중요한 지출이나 계약을 배치하세요.`,
      ],
      work: [
        `관성 ${f.officer}개, 식신·상관 ${f.output}개, 인성 ${f.resource}개입니다. ${f.topGods.map((g) => KO_CAREER[g.key]).join(' ')}`,
        `${f.luckDirection === 'forward' ? '대운은 순행으로 새로 열리는 쪽에 힘이 실립니다.' : '대운은 역행으로 익혀 온 것을 다듬을 때 힘이 실립니다.'} ${f.cycles[0] ? `${f.cycles[0].startAge}세 무렵 ${f.cycles[0].label} 대운은 ${KO_LUCK_REL[f.cycles[0].relation]}` : ''} 이직이나 새 일은 ${elName(resourceEl, 'ko')} 기운이 드는 ${KO_MONTHS[resourceEl]}에 움직이면 한결 수월합니다.`,
      ],
      year: [
        `2027년 정미(丁未)는 불과 흙의 해입니다. ${f.dmHanja} 일간에게 불은 ${KO_RELATION[relationOf('fire', f.dmElement)]}, 흙은 ${KO_RELATION[relationOf('earth', f.dmElement)]}입니다.`,
        `힘이 실리는 달은 ${KO_MONTHS[resourceEl]}, 조심할 달은 ${KO_MONTHS[officerEl]}입니다. 좋은 달에 중요한 일을 배치하고, 무거운 달에는 약속을 줄이고 몸을 먼저 챙기세요.`,
      ],
      energy: [
        `오행은 ${elName(f.strongest, 'ko')} ${f.strongestCount}개(${f.strongestPct}%)로 가장 무겁고 ${f.missing.length ? `${f.missing.map((e) => elName(e, 'ko')).join('·')} 기운이 비어 있습니다` : '다섯 기운이 고루 있습니다'}. ${elStrong(f.strongest, 'ko')}`,
        `지칠 때는 ${f.dmCopy.title}의 결을 거꾸로 쓰지 말고 ${elName(resourceEl, 'ko')} 기운을 곁에 두세요. ${elAbsent(resourceEl, 'ko')} 잠은 평소보다 삼십 분 먼저 재우는 것만으로 회복이 달라집니다.`,
      ],
      general: [
        `${f.dmHanja}(${f.dmKo}) 일간은 ${f.dmCopy.epithet} 쪽으로 기웁니다. ${f.dmCopy.body[1]}`,
        `이 질문에 바로 답하기에는 주제가 조금 넓습니다. 연애, 돈, 일, 2027년 운세 중 하나로 물어보시면 이 사주에 맞춰 더 구체적으로 풀어 드릴게요.`,
      ],
    };
    return { answer: ko[topic].join('\n\n'), evidenceTags: evidenceByTopic[topic] };
  }

  if (lang === 'en') {
    const en: Record<Topic, string[]> = {
      love: [
        `As the ${f.dmRoman} Day Master, you meet relationships ${f.officer > 0 ? 'through the officer stars — responsibility and courtesy come first' : 'without a frame — ease and space come first'}. You open up when the other person is consistently reliable, and action stays with you longer than words.`,
        f.wealth > 0
          ? `With ${f.wealth} wealth star${f.wealth > 1 ? 's' : ''}, you give generously to someone you like. Keep some back for yourself so you do not give everything first and tire. ${elName(f.strongest, 'en')} at ${f.strongestCount} runs strong — when emotion rises, sleeping on your words for a day helps.`
          : `With no wealth star, you move when the other person comes toward you. Say one sentence about what you want first. ${elName(f.strongest, 'en')} at ${f.strongestCount} leads your chart, so waiting for their tempo will smooth things.`,
      ],
      money: [
        `You have ${f.wealth} wealth star${f.wealth === 1 ? '' : 's'}. ${f.jeongjae > 0 ? `Direct Wealth at ${f.jeongjae} suits earning steadily and keeping it.` : ''} ${f.pyeonjae > 0 ? `Indirect Wealth at ${f.pyeonjae} adds a feel for opportunities across a wide field.` : ''} ${f.wealth === 0 ? 'With no wealth star, money builds slowly through work already at hand. Plant the seed first.' : ''}`,
        `${elStrong(f.strongest, 'en')} ${f.output > 0 ? `Your ${f.output} output star${f.output > 1 ? 's' : ''} give you a way to turn craft into money. ` : ''}Put important spending or contracts in ${EN_MONTHS[resourceEl]}, when ${elName(resourceEl, 'en').toLowerCase()} supports you.`,
      ],
      work: [
        `Officer stars ${f.officer}, output stars ${f.output}, resource stars ${f.resource}. ${f.topGods.map((g) => g.copy.line).join(' ')}`,
        `${f.luckDirection === 'forward' ? 'Your luck cycle runs forward, so momentum comes from what is opening.' : 'Your luck cycle runs backward, so momentum comes from refining what you carry.'} ${f.cycles[0] ? `The ${f.cycles[0].label} cycle from about age ${f.cycles[0].startAge}: ${EN_RELATION[f.cycles[0].relation]}.` : ''} A move or new role goes easier in ${EN_MONTHS[resourceEl]}, when ${elName(resourceEl, 'en').toLowerCase()} arrives.`,
      ],
      year: [
        `2027 is Jeongmi (丁未), a year of Fire over Earth. For your Day Master, Fire arrives as ${EN_RELATION_SHORT[relationOf('fire', f.dmElement)]} and Earth as ${EN_RELATION_SHORT[relationOf('earth', f.dmElement)]}.`,
        `Months with momentum: ${EN_MONTHS[resourceEl]}. Months to move gently: ${EN_MONTHS[officerEl]}. Put the important moves in the first and trim commitments, look after your body in the second.`,
      ],
      energy: [
        `${elName(f.strongest, 'en')} leads at ${f.strongestCount} (${f.strongestPct}%)${f.missing.length ? `, and ${f.missing.map((e) => elName(e, 'en').toLowerCase()).join(' and ')} is absent` : ', with all five elements present'}. ${elStrong(f.strongest, 'en')}`,
        `When you tire, invite ${elName(resourceEl, 'en').toLowerCase()} rather than pushing ${f.dmCopy.title} harder. ${elAbsent(resourceEl, 'en')} Going to bed thirty minutes earlier already changes how you recover.`,
      ],
      general: [
        `Your ${f.dmHanja} Day Master leans toward ${f.dmCopy.epithet.toLowerCase()}. ${f.dmCopy.body[1]}`,
        'That question is a little broad to answer straight away. Ask about love, money, work or 2027 specifically and I can draw a sharper answer from this chart.',
      ],
    };
    return { answer: en[topic].join('\n\n'), evidenceTags: evidenceByTopic[topic] };
  }

  const ja: Record<Topic, string[]> = {
    love: [
      `${f.dmHanja}（${f.dmJa}）の日干は、関係の中で${f.officer > 0 ? '官星の形どおり、責任と礼儀を先に見ます' : '枠に当てはめるより、楽な間を先に感じます'}。相手が続けて信頼を示したときに心が開き、言葉より行動が長く残ります。`,
      f.wealth > 0
        ? `財星が${f.wealth}個あり、好きな人には惜しまず使うほうです。先に全部出して疲れないよう、自分の分も残してください。${elName(f.strongest, 'ja')}の気が${f.strongestCount}個と強く、感情が先に立つときは一日置いてから言葉にすると効きます。`
        : `財星がなく、相手が近づいてきたときに心が動きます。望みを一文で先に伝えてみてください。${elName(f.strongest, 'ja')}の気が${f.strongestCount}個あり自分の形が先に出るぶん、相手の速さを待つとよいでしょう。`,
    ],
    money: [
      `財星は${f.wealth}個です。${f.jeongjae > 0 ? `正財が${f.jeongjae}個あり、こつこつ稼いで守る形が体に合います。` : ''} ${f.pyeonjae > 0 ? `偏財が${f.pyeonjae}個あり、機会が広く巡るほうにも目が向きます。` : ''} ${f.wealth === 0 ? '財星がなく、お金は手に馴染んだ仕事からゆっくり積み上がります。種を先にまくほうが合います。' : ''}`,
      `${elStrong(f.strongest, 'ja')} ${f.output > 0 ? `食傷が${f.output}個あり、腕をお金に変える道があります。 ` : ''}${elName(resourceEl, 'ja')}の気が入る${JA_MONTHS[resourceEl]}に大事な支出や契約を置いてください。`,
    ],
    work: [
      `官星${f.officer}個、食傷${f.output}個、印星${f.resource}個です。${f.topGods.map((g) => g.copy.line).join(' ')}`,
      `${f.luckDirection === 'forward' ? '大運は順行で、新しく開くほうに力が乗ります。' : '大運は逆行で、身につけてきたものを整えるときに力が乗ります。'} ${f.cycles[0] ? `${f.cycles[0].startAge}歳ごろの${f.cycles[0].label}大運は${JA_RELATION[f.cycles[0].relation]}` : ''} 転職や新しい仕事は${elName(resourceEl, 'ja')}の気が入る${JA_MONTHS[resourceEl]}に動くと進みやすいです。`,
    ],
    year: [
      `2027年は丁未（ひのと・ひつじ）で、火と土の年です。${f.dmHanja}の日干にとって火は${JA_RELATION_SHORT[relationOf('fire', f.dmElement)]}、土は${JA_RELATION_SHORT[relationOf('earth', f.dmElement)]}です。`,
      `力が乗る月は${JA_MONTHS[resourceEl]}、気をつけたい月は${JA_MONTHS[officerEl]}です。よい月に大事なことを置き、重い月は約束を減らして体を先に整えてください。`,
    ],
    energy: [
      `五行は${elName(f.strongest, 'ja')}${f.strongestCount}個（${f.strongestPct}%）で最も重く、${f.missing.length ? `${f.missing.map((e) => elName(e, 'ja')).join('・')}の気が欠けています` : '五つの気がそろっています'}。${elStrong(f.strongest, 'ja')}`,
      `疲れたときは${f.dmCopy.title}の形を逆に使わず、${elName(resourceEl, 'ja')}の気をそばに置いてください。${elAbsent(resourceEl, 'ja')} 睡眠は普段より三十分早く寝るだけでも回復が変わります。`,
    ],
    general: [
      `${f.dmHanja}（${f.dmJa}）の日干は「${f.dmCopy.epithet}」のほうへ傾きます。${f.dmCopy.body[1]}`,
      'この質問だけでは少し幅が広いです。恋愛、お金、仕事、2027年の運勢のどれかで聞いていただければ、この命式に合わせてもう少し具体的に読みます。',
    ],
  };
  return { answer: ja[topic].join('\n\n'), evidenceTags: evidenceByTopic[topic] };
}

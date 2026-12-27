/**
 * SajuMemo M2 — sample report generator (ko / en / ja, 4 products).
 *
 * Used ONLY by the "샘플 리포트 보기" preview while the AI backend is not connected yet.
 * No network call, no payment: the text is composed on-device from the same calculated chart
 * facts the real M2 API would send to the LLM (day master, element counts, ten gods, luck),
 * and passes the same report schema validation as live reports.
 */
import { calculateChart } from '../engine/chart';
import { CONTROLS, GENERATES, splitPillar, stemFromKo } from '../engine/core';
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
  hanja: string;
  ja: string;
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
  const cycles: CycleFact[] = payload.luck.cycles.slice(0, 3).map((cycle, i) => {
    const stemKo = splitPillar(cycle.ko).stemKo;
    const element = stemFromKo(stemKo).element;
    return {
      hangul: cycle.ko,
      hanja: cycle.hanja,
      ja: cycle.ja,
      label: lang === 'ko' ? cycle.ko : lang === 'ja' ? `${cycle.hanja}（${cycle.ja}）` : cycle.roman,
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

/** Korean particle helper: 불이 / 나무가, 쇠가 / 물이 … */
function koWithParticle(word: string, withBatchim: string, withoutBatchim: string): string {
  const code = word.charCodeAt(word.length - 1);
  const hasBatchim = code >= 0xac00 && code <= 0xd7a3 && (code - 0xac00) % 28 !== 0;
  return `${word}${hasBatchim ? withBatchim : withoutBatchim}`;
}
const koSubj = (word: string): string => koWithParticle(word, '이', '가');
const koCopula = (word: string): string => koWithParticle(word, '이에요', '예요');

/** Joins non-empty fragments with one space so paragraphs never show double spaces. */
function join(...parts: Array<string | null | undefined | false>): string {
  return parts
    .filter((p): p is string => Boolean(p && p.trim().length > 0))
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const KO_GOD_GLOSS: Record<TenGodKey, string> = {
  bigyeon: '나와 같은 기운',
  geopjae: '판을 흔드는 기운',
  siksin: '편하게 흐르는 재능',
  sanggwan: '틀을 깨는 표현',
  pyeonjae: '넓게 오는 돈과 기회',
  jeongjae: '꾸준히 버는 돈',
  pyeongwan: '압박 속에서 단련되는 힘',
  jeonggwan: '책임과 질서',
  pyeonin: '남다른 배움과 직관',
  jeongin: '배움과 든든한 도움',
};

const KO_RELATION: Record<Relation, string> = {
  same: '나와 같은 결이라 기운이 겹쳐 드러나는 쪽',
  resource: '나를 받쳐 주고 힘을 보태 주는 쪽',
  output: '내가 기운을 써서 밖으로 내보내는 쪽',
  officer: '나를 다잡고 책임을 지우는 쪽',
  wealth: '내가 다루고 손에 넣어야 하는 쪽',
};

const KO_MONEY_TIP: Record<ElementKey, string> = {
  wood: '나무가 가장 많아 새 일에 돈이 먼저 나가는 편이에요. 벌리는 씀씀이보다 씨앗 자금을 따로 떼어 두는 쪽이 남아요.',
  fire: '불이 가장 많아 감정이 오르면 지갑이 먼저 열려요. 큰 지출은 하루 묵혔다가 정하는 규칙이 약이 돼요.',
  earth: '흙이 가장 많아 안전한 곳에 묶어 두려는 마음이 커요. 굳은 곳에만 두지 말고 한 갈래는 일에 다시 써 보세요.',
  metal: '쇠가 가장 많아 계산이 빠르고 새는 곳을 잘 찾아요. 다만 아끼는 만큼 사람에게 쓰는 돈을 아깝게 여기지 않게 해요.',
  water: '물이 가장 많아 돈이 여기저기 흘러다니기 쉬워요. 통장을 나눠 흐름을 눈에 보이게 해 두면 모이기 시작해요.',
};

const KO_GOD_MONEY: Record<TenGodKey, string> = {
  bigyeon: '비견(나와 같은 기운)이 강하면 동업이나 지인 거래에서 돈 계산이 흐려지기 쉬워요. 나누는 기준을 글로 남겨 두세요.',
  geopjae: '겁재(판을 흔드는 기운)가 강하면 한 번에 크게 쓰는 충동이 올 수 있어요. 결제 전에 하루만 기다려도 막을 수 있어요.',
  siksin: '식신(편하게 흐르는 재능)이 강하면 꾸준히 만들어 내는 일에서 소득이 따라와요. 잘하는 것을 반복하는 쪽이 남아요.',
  sanggwan: '상관(틀을 깨는 표현)이 강하면 재주와 말솜씨로 돈을 벌어요. 다만 말이 앞서 계약이 흐려지지 않게 확인하세요.',
  pyeonjae: '편재(넓게 오는 돈과 기회)가 강하면 기회가 여러 곳으로 오가요. 씀씀이도 같이 커지기 쉬우니 한도를 정해 두세요.',
  jeongjae: '정재(꾸준히 버는 돈)가 강하면 꾸준히 벌어 지키는 방식이 몸에 맞아요. 한 방보다 쌓는 쪽이 이득이에요.',
  pyeongwan: '편관(압박 속에서 단련되는 힘)이 강하면 성과 압박이 돈을 부르지만, 몸을 혹사하며 버는 쪽이 될 수 있어요. 속도를 조절하세요.',
  jeonggwan: '정관(책임과 질서)이 강하면 직장과 제도 안에서 소득이 안정돼요. 맡은 자리의 신뢰가 곧 재물이 돼요.',
  pyeonin: '편인(남다른 배움과 직관)이 강하면 남다른 길에서 돈이 나와요. 생각만 길어지지 않게 실행 날짜를 정하세요.',
  jeongin: '정인(배움과 든든한 도움)이 강하면 배움과 자격이 소득의 바탕이 돼요. 자격증이나 과정 하나가 수입을 올려요.',
};

const KO_CAREER: Record<TenGodKey, string> = {
  bigyeon: '비견(나와 같은 기운)이 강한 편이라 동료와 나란히 설 때 힘이 나요. 다만 주도권 다툼은 미리 역할을 나눠 두면 줄어요.',
  geopjae: '겁재(판을 흔드는 기운)가 있어 승부처에서 과감해져요. 판을 키우기보다 한 번에 하나를 끝내는 쪽이 남는 이득이 돼요.',
  siksin: '식신(편하게 흐르는 재능)이 있어 만들어 내는 일, 꾸준히 결과가 쌓이는 일에서 힘이 나요.',
  sanggwan: '상관(틀을 깨는 표현)이 있어 틀을 깨는 기획과 표현에서 재능이 드러나요. 말보다 결과물로 보여 줄 때 인정받아요.',
  pyeonjae: '편재(넓게 오는 돈과 기회)가 있어 사람과 기회를 넓게 다루는 일이 맞아요.',
  jeongjae: '정재(꾸준히 버는 돈)가 있어 기준이 분명한 일, 관리와 운영 쪽이 맞아요.',
  pyeongwan: '편관(압박 속에서 단련되는 힘)이 있어 압박이 큰 자리에서 오히려 강해져요.',
  jeonggwan: '정관(책임과 질서)이 있어 책임과 절차가 분명한 자리에서 신뢰를 얻어요.',
  pyeonin: '편인(남다른 배움과 직관)이 있어 남들이 안 가는 길에서 답을 찾아요.',
  jeongin: '정인(배움과 든든한 도움)이 있어 배움을 바탕으로 사람을 가르치거나 돕는 자리가 잘 맞아요.',
};

const KO_LUCK_REL: Record<Relation, string> = {
  same: '내 기운이 한껏 드러나는 10년이에요. 내 이름으로 밀어붙일 일을 고르면 좋아요.',
  resource: '배움, 자격, 뒤에서 도와주는 사람이 붙는 시기예요.',
  output: '만들고 표현하는 일이 잘 풀리는 시기예요. 지치지 않게 나눠서 써요.',
  officer: '책임과 압박이 늘어나는 시기예요. 버티기보다 기준을 세워 맡을 것만 맡으면 오히려 자리가 올라가요.',
  wealth: '손에 넣고 싶은 것들이 눈에 들어오는 시기예요. 기회를 잡되, 지키는 규칙도 함께 세워요.',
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
  const strongSubj = koSubj(strongName);
  const missingText = f.missing.length
    ? `${f.missing.map((e) => elName(e, 'ko')).join('·')} 기운이 하나도 없어요.`
    : '오행 다섯이 모두 들어 있어요.';
  const godLine = f.topGods.length
    ? `십신(일간과 다른 글자의 관계를 열 가지 이름으로 나눈 것)에서는 ${f.topGods
        .map((g) => `${g.copy.name}(${KO_GOD_GLOSS[g.key]}) ${g.count}개`)
        .join(', ')}가 눈에 띄어요.`
    : '';
  const dpLine = `태어난 날의 두 글자(일주)는 ${f.dpCopy.name} — ${f.dpCopy.line}`;

  const officerLine =
    f.officer > 0
      ? `관계에서는 책임과 예의를 먼저 봐요. 관성(나를 바르게 잡아 주는 책임의 별)이 ${f.officer}개라, 상대가 신뢰를 보여 줄 때 마음이 열리고 말보다 꾸준한 행동이 오래 남아요.`
      : '관계를 틀에 맞추기보다 편안한 사이를 원해요. 관성(책임의 별)이 없어서, 서로 기대는 방식이 다를 때 서운함이 생기기 쉬워요.';
  const wealthLoveLine =
    f.wealth > 0
      ? `재성(좋아하는 사람에게 마음을 쓰는 별)이 ${f.wealth}개라 좋아하는 사람에게 아낌없이 쓰는 편이에요. 먼저 다 주고 지치지 않게 속도를 맞춰 보세요.`
      : '재성(좋아하는 사람에게 마음을 쓰는 별)이 없어서 상대가 먼저 다가와 줄 때 마음이 움직여요. 표현을 조금 더 보태 보세요.';
  const peerLoveLine =
    f.peer > 0
      ? `비견·겁재(나와 같은 기운)가 ${f.peer}개 있어 친구처럼 편한 사이에서 끌림이 커요. 고집이 부딪히면 한 박자 쉬어 가는 대화가 약이 돼요.`
      : '비견·겁재(나와 같은 기운)가 없어 상대의 결에 맞춰 주는 편이에요. 내가 원하는 것을 말로 먼저 꺼내 보세요.';

  const luckDirLine =
    f.luckDirection === 'forward'
      ? '대운은 순행이라 새로 열리는 쪽으로 움직일 때 힘이 실려요.'
      : '대운은 역행이라 지나온 것을 정리하고 다듬을 때 힘이 실려요.';
  const luckDirFirst =
    f.luckDirection === 'forward'
      ? '대운(10년마다 바뀌는 큰 운의 흐름)은 순행이라 새로 열리는 쪽으로 움직일 때 힘이 실려요.'
      : '대운(10년마다 바뀌는 큰 운의 흐름)은 역행이라 지나온 것을 정리하고 다듬을 때 힘이 실려요.';
  const firstCycle = f.cycles[0];
  const luckStartText = f.luckStartMonths > 0 ? `${f.luckStartYears}년 ${f.luckStartMonths}개월` : `${f.luckStartYears}년`;

  const resourceEl = elementGenerating(f.dmElement);
  const officerEl = elementControlling(f.dmElement);
  const resourceName = elName(resourceEl, 'ko');
  const officerName = elName(officerEl, 'ko');
  const opportunityMonths = KO_MONTHS[resourceEl];
  const cautionMonths = KO_MONTHS[officerEl];
  const fireRel = relationOf('fire', f.dmElement);
  const earthRel = relationOf('earth', f.dmElement);

  const strengthTip = `내 기운을 도와주는 ${koSubj(resourceName)} 들어오는 ${opportunityMonths}에 중요한 일을 배치하면 좋아요.`;
  const cautionTip = `반대로 나를 누르는 ${koSubj(officerName)} ${cautionMonths}에 들어와요. 이때는 큰 결정을 미루고 일정을 조금 비워 두는 게 좋아요.`;

  const seasonText = (seasonEl: ElementKey, extraEl: ElementKey, seasonName: string, advice: string): string[] => {
    const a = f.counts[seasonEl];
    const b = f.counts[extraEl];
    return [
      `${seasonName}. 이 시기에는 ${elName(seasonEl, 'ko')} 기운과 ${elName(extraEl, 'ko')} 기운이 함께 올라와요. 내 사주에는 ${elName(seasonEl, 'ko')} ${a}개, ${elName(extraEl, 'ko')} ${b}개가 있어요.`,
      join(advice, a === 0 ? elAbsent(seasonEl, 'ko') : ''),
    ];
  };

  const wealthHead =
    f.wealth > 0
      ? `재성(돈과 결과를 뜻하는 별)이 ${f.wealth}개예요.`
      : '재성(돈과 결과를 뜻하는 별)이 없어요. 돈은 한 번에 크게 들어오기보다 손에 익은 일에서 천천히 쌓이는 편이에요. 벌이의 씨앗을 먼저 심어 보세요.';

  const yearCentre =
    fireRel === 'officer' || earthRel === 'officer'
      ? '책임이 늘고 일정이 빡빡해지는 흐름'
      : fireRel === 'wealth' || earthRel === 'wealth'
        ? '손에 넣고 다루려는 일이 몰리는 흐름'
        : '드러내고 만들어 내는 흐름';

  const sections: Record<string, SectionBody> = {
    temperament: {
      paragraphs: [
        `${dm} 일간(나를 나타내는 중심 글자)은 "${f.dmCopy.epithet}" 쪽으로 기울어요. ${f.dmCopy.body[0]}`,
        `${f.dmCopy.body[1]}`,
        join(`오행(목·화·토·금·수 다섯 기운)은 ${f.total}개 중 ${strongName} ${f.strongestCount}개(${f.strongestPct}%)로 가장 많고, ${missingText}`, elStrong(f.strongest, 'ko'), godLine, dpLine),
      ],
      evidence: ['day_master', 'elements', 'ten_gods'],
    },
    love: {
      paragraphs: [
        join(officerLine, wealthLoveLine),
        join(
          peerLoveLine,
          `오행에서는 ${strongSubj} ${f.strongestCount}개로 가장 많아요. ${elName(f.strongest, 'ko')} 쪽으로 기운이 쏠린 만큼 관계에서도 이 결이 먼저 나와요. 상대가 다른 결로 반응해도 조급해하지 마세요.`,
        ),
      ],
      evidence: ['ten_gods', 'elements'],
    },
    wealth: {
      paragraphs: [
        join(
          wealthHead,
          f.jeongjae > 0 ? `정재(꾸준히 벌어 지키는 돈)가 ${f.jeongjae}개라 꾸준히 버는 방식이 몸에 맞아요.` : '',
          f.pyeonjae > 0 ? `편재(넓게 오는 돈)가 ${f.pyeonjae}개라 기회가 넓게 오가는 쪽도 함께 봐요.` : '',
          f.topGods[0] ? KO_GOD_MONEY[f.topGods[0].key] : '',
        ),
        join(
          KO_MONEY_TIP[f.strongest],
          f.missing.length ? elAbsent(f.missing[0], 'ko') : '',
          f.output > 0
            ? `식신·상관(표현과 재능의 별)이 ${f.output}개라 재주를 돈으로 바꿀 수 있어요.`
            : '식신·상관(표현과 재능의 별)이 없어 재주를 돈으로 바꾸는 연습이 필요해요.',
          strengthTip,
        ),
      ],
      evidence: ['ten_gods', 'elements'],
    },
    career: {
      paragraphs: [
        `일에서 어떤 결이 힘을 발휘하는지는 십신(관계를 나타내는 열 가지 별)의 개수로 먼저 봐요. 관성(책임·질서의 별) ${f.officer}개, 식신·상관(표현·재능의 별) ${f.output}개, 인성(배움·도움의 별) ${f.resource}개예요. ${f.topGods.map((g) => KO_CAREER[g.key]).join(' ')}`,
        join(
          `${f.dmCopy.title} 일간은 ${f.dmCopy.keywords.join('·')}의 결로 일해요.`,
          luckDirFirst,
          firstCycle
            ? `${firstCycle.startAge}세쯤 시작하는 첫 대운 ${firstCycle.label}은 ${elName(firstCycle.element, 'ko')} 기운이 들어오는 시기예요. ${KO_REL_SHORT[firstCycle.relation]}이라, 이때 일자리는 ${elName(firstCycle.element, 'ko')} 기운이 강한 분야와 맞을 때 오래가요.`
            : '',
        ),
      ],
      evidence: ['ten_gods', 'day_master', 'luck'],
    },
    luck_10y: {
      paragraphs: [
        `${luckDirLine} 대운은 ${luckStartText}쯤 시작해 10년마다 바뀌어요.`,
        ...f.cycles.map(
          (c) =>
            `${c.startAge}~${c.endAge}세 ${c.label} 대운은 ${elName(c.element, 'ko')} 기운이 들어오는 10년이에요. ${KO_REL_SHORT[c.relation]} — ${KO_LUCK_REL[c.relation]}`,
        ),
      ],
      evidence: ['luck', 'day_master'],
    },
    chemistry: p
      ? {
          paragraphs: [
            `두 사람의 일간(중심 글자)은 내가 ${f.dmHanja}(${elName(f.dmElement, 'ko')}), 상대가 ${p.dmHanja}(${elName(p.dmElement, 'ko')})예요. 내 기운은 상대에게 ${KO_REL_SHORT[relationOf(f.dmElement, p.dmElement)]}으로, 상대 기운은 나에게 ${KO_REL_SHORT[relationOf(p.dmElement, f.dmElement)]}으로 작용해요. 끌림은 상대 기운이 나에게 닿는 이 자리에서 먼저 생겨요.`,
            join(
              `오행을 견주면 내 사주는 ${strongName} ${f.strongestCount}개, 상대는 ${elName(p.strongest, 'ko')} ${p.strongestCount}개로 무게의 중심이 달라요.`,
              f.missing.length
                ? f.missing.filter((e) => p.counts[e] > 0).length > 0
                  ? `내게 없는 ${f.missing.filter((e) => p.counts[e] > 0).map((e) => elName(e, 'ko')).join('·')} 기운을 상대가 ${f.missing.filter((e) => p.counts[e] > 0).map((e) => p.counts[e]).join('·')}개 갖고 있어요. 서로 빈 곳을 채워 주는 사이예요.`
                  : `내게 없는 ${f.missing.map((e) => elName(e, 'ko')).join('·')} 기운은 상대에게도 없어요. 같은 빈 곳을 가진 사이라 함께 채워 가면 좋아요.`
                : '둘 다 오행이 고루 있어 서로의 결을 닮아 가요.',
              `십신은 내 쪽 ${f.topGods.map((g) => `${g.copy.name}(${KO_GOD_GLOSS[g.key]}) ${g.count}개`).join(', ')}, 상대 쪽 ${p.topGods.map((g) => `${g.copy.name}(${KO_GOD_GLOSS[g.key]}) ${g.count}개`).join(', ')}가 중심이에요.`,
            ),
          ],
          evidence: ['day_master', 'elements', 'ten_gods'],
        }
      : {
          paragraphs: [
            '상대의 사주가 함께 들어오지 않아 내 사주에서 관계로 드러나는 결만 읽어요.',
            `${dm} 일간은 관계에서 ${KO_RELATION[relationOf(f.dmElement, f.dmElement)]}으로 나서는 편이에요. ${f.dpCopy.name} 일주는 ${f.dpCopy.line}`,
          ],
          evidence: ['day_master', 'elements'],
        },
    conflict: p
      ? {
          paragraphs: [
            `부딪히는 지점은 상대 기운이 나에게 ${KO_REL_SHORT[relationOf(p.dmElement, f.dmElement)]}으로 작용하는 데서 시작돼요. 서로 다른 결이 만나는 자리라, 같은 일을 겪어도 상대는 자기 방식으로 밀고 나는 내 속도를 지키려 해요.`,
            join(
              `상대 사주는 ${koSubj(elName(p.strongest, 'ko'))} ${p.strongestCount}개로 가장 많고, 내 사주는 ${strongSubj} ${f.strongestCount}개예요.`,
              p.strongest === f.strongest
                ? '같은 기운이 겹쳐 고집이 만나면 양보가 늦어져요. 결정을 미루지 말고 한 사람이 마무리하는 규칙을 정하세요.'
                : '서로 다른 기운이 서로를 자극하는 편이에요. 상대의 말투를 내 기준으로 해석하지 않는 연습이 필요해요.',
            ),
          ],
          evidence: ['day_master', 'elements'],
        }
      : {
          paragraphs: [
            '상대 사주가 없어 두 사람 사이의 충돌은 다루지 않아요.',
            `내 사주 안에서는 ${koSubj(strongName)} ${f.strongestCount}개와 ${f.missing.length ? `비어 있는 ${elName(f.missing[0], 'ko')}` : '고른 오행'} 사이의 긴장이 관계에서 반복되는 주제로 나타나요.`,
          ],
          evidence: ['elements'],
        },
    tips: {
      paragraphs: ['두 사람이 오래 가도록 세 가지를 제안해요.'],
      bullets: [
        `${f.dmCopy.title}인 내가 지칠 때는 말수가 줄어요. 조용함을 거절이 아니라 충전으로 읽어 주세요.`,
        `두 사람의 오행(${strongName}·${p ? elName(p.strongest, 'ko') : officerName})이 만나는 지점은 정기적으로 함께 움직이면 풀려요.`,
        '결정을 미뤘을 때는 하루 안에 다시 꺼내는 규칙을 정해 두면 서운함이 쌓이지 않아요.',
      ],
      evidence: ['day_master', 'elements', 'ten_gods'],
    },
    year_overview: {
      paragraphs: [
        `2027년은 정미(丁未)의 해예요. 하늘의 정(丁)은 불, 땅의 미(未)는 흙이에요. 내 일간 ${dm}에게 불은 ${KO_RELATION[fireRel]}, 흙은 ${KO_RELATION[earthRel]}으로 들어와요.`,
        `한 해 동안 ${KO_REL_SHORT[fireRel]}과 ${KO_REL_SHORT[earthRel]}이 함께 들어와요. 그래서 2027년의 중심에는 ${yearCentre}이 놓여요. ${luckDirLine}`,
      ],
      evidence: ['day_master', 'luck'],
    },
    months_1_3: {
      paragraphs: seasonText('wood', 'fire', '1~3월은 겨울 끝에서 봄으로 넘어가는 구간이에요', '이 시기에는 새로 벌이기보다 몸을 깨우고 계획을 정리하는 쪽이 맞아요.'),
      evidence: ['elements'],
    },
    months_4_6: {
      paragraphs: seasonText('fire', 'earth', '4~6월은 봄에서 초여름으로 넘어가는 구간이에요', '표현과 발표, 사람을 만나는 일이 늘어나는 때예요. 에너지를 밖으로 쓰되 한 주에 한 번은 쉬어 가세요.'),
      evidence: ['elements'],
    },
    months_7_9: {
      paragraphs: seasonText('earth', 'metal', '7~9월은 한여름에서 초가을로 넘어가는 구간이에요', '벌려 둔 일을 수습하고 정리하는 쪽이 남아요. 새 약속보다 마무리에 힘을 주세요.'),
      evidence: ['elements'],
    },
    months_10_12: {
      paragraphs: seasonText('metal', 'water', '10~12월은 초가을에서 초겨울로 넘어가는 구간이에요', '한 해를 돌아보며 내려놓을 것을 덜어 내는 때예요. 배움을 하나 더하는 것도 이 구간에 잘 맞아요.'),
      evidence: ['elements'],
    },
    opportunity: {
      paragraphs: [
        `내 일간 ${dm}에게 힘을 보태는 기운은 ${koCopula(resourceName)}. 2027년에는 ${koSubj(opportunityMonths)} 그 기간이에요.`,
        `중요한 면접·계약·발표는 이 달들에 잡아 보세요. 기운이 좋은 달에도 준비 없는 확장은 피하고, 한 번에 하나씩 끝내는 쪽이 남아요.`,
      ],
      evidence: ['elements', 'luck'],
    },
    caution: {
      paragraphs: [
        `내 일간 ${dm}을 누르는 기운은 ${koCopula(officerName)}. 2027년에는 ${koSubj(cautionMonths)} 그 기간이에요.`,
        `${cautionTip} 조심할 달이라고 아무것도 하지 말라는 뜻은 아니에요. 약속을 줄이고 몸을 먼저 챙기면 무리 없이 지나가요.`,
      ],
      evidence: ['elements', 'day_master'],
    },
  };
  return sections;
}

// ============================================================================
// English
// ============================================================================

const EN_GOD_GLOSS: Record<TenGodKey, string> = {
  bigyeon: 'the same energy as you',
  geopjae: 'the bold drive that shakes the table',
  siksin: 'talent that flows out easily',
  sanggwan: 'sharp, original expression',
  pyeonjae: 'money and chances across a wide field',
  jeongjae: 'steady money you earn and keep',
  pyeongwan: 'strength forged under pressure',
  jeonggwan: 'order and responsibility',
  pyeonin: 'unusual learning and intuition',
  jeongin: 'learning and support',
};

const EN_RELATION_SHORT: Record<Relation, string> = {
  same: 'the same current',
  resource: 'the current that feeds you',
  output: 'the current you send out',
  officer: 'the current that presses on you',
  wealth: 'the current you work to hold',
};

const EN_RELATION: Record<Relation, string> = {
  same: 'It doubles your own energy, so what you put your name on shows up clearly.',
  resource: 'It feeds and backs you, bringing study, credentials and people who support you from behind.',
  output: 'It is energy you spend outward, so making and expressing go well as long as you pace yourself.',
  officer: 'It adds responsibility and pressure, and you rise by choosing only the duties that are yours.',
  wealth: 'It puts things in front of you to handle and earn, so take the opening and set the rules for keeping it.',
};

/** How one person's element meets the other's — takes the pronoun of the other person. */
const EN_REL_VERB: Record<Relation, (other: string) => string> = {
  same: () => 'is the same current as the other person’s own',
  resource: (other) => `feeds and backs ${other}`,
  output: (other) => `flows outward toward ${other}`,
  officer: (other) => `presses on ${other}`,
  wealth: (other) => `puts things in front of ${other} to handle and earn`,
};

const EN_MONTHS: Record<ElementKey, string> = {
  wood: 'February to April',
  fire: 'May to July',
  earth: 'the seasonal turns in April, July and October',
  metal: 'August to October',
  water: 'November to January',
};

function enSections(f: SampleFacts, p: SampleFacts | null): Record<string, SectionBody> {
  const strongName = elName(f.strongest, 'en');
  const strongLower = strongName.toLowerCase();
  const missingText = f.missing.length
    ? `No ${f.missing.map((e) => elName(e, 'en').toLowerCase()).join(' or ')} appears at all.`
    : 'All five elements are present.';
  const godLine = f.topGods.length
    ? `The ten gods (ten relationship labels between your Day Master and the other characters) show ${f.topGods
        .map((g) => `${g.copy.name} (${EN_GOD_GLOSS[g.key]}) ${g.count}`)
        .join(', ')}.`
    : '';
  const dpLine = `The day pillar (the two characters of your birth day) is ${f.dpCopy.name} — ${f.dpCopy.line}`;

  const officerLine =
    f.officer > 0
      ? `In relationships you look at responsibility and courtesy first. With ${f.officer} officer star${f.officer > 1 ? 's' : ''} (the star of responsibility and order), you open up when the other person proves reliable, and steady action stays with you longer than words.`
      : 'With no officer star (the star of responsibility and order), you want a relationship that fits your own shape rather than a frame. When the two of you lean in different ways, small resentments gather easily.';
  const wealthLoveLine =
    f.wealth > 0
      ? `With ${f.wealth} wealth star${f.wealth > 1 ? 's' : ''} (the star of giving and receiving), you give generously to someone you like. Match your pace so you do not give everything first and burn out.`
      : 'With no wealth star (the star of giving and receiving), you move more when the other person comes toward you. Add a little more of your own initiative.';
  const peerLoveLine =
    f.peer > 0
      ? `With ${f.peer} peer star${f.peer > 1 ? 's' : ''} (the same energy as you), you are drawn to easy, friend-like closeness. When stubbornness meets stubbornness, a beat of quiet before answering is the remedy.`
      : 'With no peer stars (the same energy as you), you adapt to the other person’s shape. Say what you want out loud first.';

  const luckDirLine =
    f.luckDirection === 'forward'
      ? 'Your luck cycle runs forward, so energy comes when you move toward what is opening.'
      : 'Your luck cycle runs backward, so energy comes when you sort and refine what you already carry.';
  const luckDirFirst =
    f.luckDirection === 'forward'
      ? 'Your luck cycle (a ten-year current that changes every ten years) runs forward — energy comes when you move toward what is opening.'
      : 'Your luck cycle (a ten-year current that changes every ten years) runs backward — energy comes when you sort and refine what you already carry.';
  const firstCycle = f.cycles[0];
  const luckStartText = f.luckStartMonths > 0 ? `${f.luckStartYears} yr ${f.luckStartMonths} mo` : `${f.luckStartYears} yr`;

  const resourceEl = elementGenerating(f.dmElement);
  const officerEl = elementControlling(f.dmElement);
  const resourceName = elName(resourceEl, 'en');
  const officerLower = elName(officerEl, 'en').toLowerCase();
  const opportunityMonths = EN_MONTHS[resourceEl];
  const cautionMonths = EN_MONTHS[officerEl];
  const fireRel = relationOf('fire', f.dmElement);
  const earthRel = relationOf('earth', f.dmElement);

  const strengthTip = `${resourceName} supports you most in ${opportunityMonths} — put important moves there.`;
  const cautionTip = `When ${officerLower} presses hardest (${cautionMonths}), postpone big decisions and leave some space in your calendar.`;

  const seasonText = (seasonEl: ElementKey, extraEl: ElementKey, seasonName: string, advice: string): string[] => {
    const a = f.counts[seasonEl];
    const b = f.counts[extraEl];
    return [
      `${seasonName}. ${elName(seasonEl, 'en')} and ${elName(extraEl, 'en')} both rise in this stretch. Your chart holds ${elName(seasonEl, 'en')} ${a} and ${elName(extraEl, 'en')} ${b}.`,
      join(advice, a === 0 ? elAbsent(seasonEl, 'en') : ''),
    ];
  };

  const wealthHead =
    f.wealth > 0
      ? `You have ${f.wealth} wealth star${f.wealth === 1 ? '' : 's'} (money and results).`
      : 'You have no wealth star (money and results), so money comes less in one wave than slowly through work already at hand. Plant the seed of the income first.';

  const yearCentre =
    fireRel === 'officer' || earthRel === 'officer'
      ? 'more responsibility and a tighter calendar'
      : fireRel === 'wealth' || earthRel === 'wealth'
        ? 'things to take hold of and handle'
        : 'showing up and making things';

  const sections: Record<string, SectionBody> = {
    temperament: {
      paragraphs: [
        `Your Day Master (the character at the centre of your chart) is ${f.dmHanja} (${f.dmRoman}): ${f.dmCopy.epithet}. ${f.dmCopy.body[0]}`,
        `${f.dmCopy.body[1]}`,
        join(`Of the ${f.total} characters, ${strongLower} is heaviest at ${f.strongestCount} (${f.strongestPct}%). ${missingText}`, elStrong(f.strongest, 'en'), godLine, dpLine),
      ],
      evidence: ['day_master', 'elements', 'ten_gods'],
    },
    love: {
      paragraphs: [
        join(officerLine, wealthLoveLine),
        join(
          peerLoveLine,
          `In the elements, ${strongLower} leads with ${f.strongestCount}. Because that grain speaks first in your relationships too, stay patient when the other person answers from a different one.`,
        ),
      ],
      evidence: ['ten_gods', 'elements'],
    },
    wealth: {
      paragraphs: [
        join(
          wealthHead,
          f.jeongjae > 0 ? `Direct Wealth (steady money you earn and keep) at ${f.jeongjae} suits earning steadily.` : '',
          f.pyeonjae > 0 ? `Indirect Wealth (money and chances across a wide field) at ${f.pyeonjae} adds a feel for opportunities that move across a wide field.` : '',
          f.topGods[0] ? `${f.topGods[0].copy.name} — ${f.topGods[0].copy.line}` : '',
        ),
        join(
          elStrong(f.strongest, 'en'),
          f.missing.length ? elAbsent(f.missing[0], 'en') : '',
          f.output > 0
            ? `Your ${f.output} output star${f.output > 1 ? 's' : ''} (talent you send out) let you turn craft into money.`
            : 'With no output star (talent you send out), practise turning craft into money.',
          strengthTip,
        ),
      ],
      evidence: ['ten_gods', 'elements'],
    },
    career: {
      paragraphs: [
        `The ten gods (ten relationship labels) show where work heads: officer stars (responsibility and order) ${f.officer}, output stars (talent you send out) ${f.output}, resource stars (learning and support) ${f.resource}. ${f.topGods.map((g) => g.copy.line).join(' ')}`,
        join(
          `Your Day Master, the ${f.dmCopy.title}, works through ${f.dmCopy.keywords.join(', ').toLowerCase()}.`,
          luckDirFirst,
          firstCycle
            ? `The first cycle, ${firstCycle.label} from about age ${firstCycle.startAge}, brings ${elName(firstCycle.element, 'en').toLowerCase()} — ${EN_RELATION_SHORT[firstCycle.relation]}. Work that matches ${elName(firstCycle.element, 'en').toLowerCase()} energy lasts longest in this stretch.`
            : '',
        ),
      ],
      evidence: ['ten_gods', 'day_master', 'luck'],
    },
    luck_10y: {
      paragraphs: [
        `${luckDirLine} The cycle begins around ${luckStartText} and changes every ten years.`,
        ...f.cycles.map(
          (c) =>
            `Ages ${c.startAge}–${c.endAge}: ${c.label} brings in ${elName(c.element, 'en').toLowerCase()} — ${EN_RELATION_SHORT[c.relation]}. ${EN_RELATION[c.relation]}`,
        ),
      ],
      evidence: ['luck', 'day_master'],
    },
    chemistry: p
      ? {
          paragraphs: [
            `Your Day Master is ${f.dmHanja} (${elName(f.dmElement, 'en')}) and theirs is ${p.dmHanja} (${elName(p.dmElement, 'en')}). Your ${elName(f.dmElement, 'en').toLowerCase()} energy ${EN_REL_VERB[relationOf(f.dmElement, p.dmElement)]('them')}, and their ${elName(p.dmElement, 'en').toLowerCase()} energy ${EN_REL_VERB[relationOf(p.dmElement, f.dmElement)]('you')} — the attraction starts there.`,
            join(
              `By element, your chart is heaviest in ${elName(f.strongest, 'en')} (${f.strongestCount}) and theirs in ${elName(p.strongest, 'en')} (${p.strongestCount}), so your weight sits in different places.`,
              f.missing.length
                ? f.missing.filter((e) => p.counts[e] > 0).length > 0
                  ? `What you lack — ${f.missing.filter((e) => p.counts[e] > 0).map((e) => elName(e, 'en').toLowerCase()).join(' and ')} — they carry (${f.missing.filter((e) => p.counts[e] > 0).map((e) => p.counts[e]).join(', ')}), so you fill in for each other.`
                  : `What you lack — ${f.missing.map((e) => elName(e, 'en').toLowerCase()).join(' and ')} — is missing for them too. You share the same gap, so fill it together.`
                : 'Both charts hold all five elements and tend to take on each other’s grain.',
              `Among the ten gods, your centre is ${f.topGods.map((g) => `${g.copy.name} (${EN_GOD_GLOSS[g.key]}) ${g.count}`).join(', ')} and theirs is ${p.topGods.map((g) => `${g.copy.name} ${p.gods[g.key]}`).join(', ')}.`,
            ),
          ],
          evidence: ['day_master', 'elements', 'ten_gods'],
        }
      : {
          paragraphs: [
            'No partner chart came with this reading, so this section reads only what your own chart says about relationships.',
            `As ${f.dmHanja} (${f.dmRoman}), you step into relationships from ${EN_RELATION_SHORT[relationOf(f.dmElement, f.dmElement)]}. ${f.dpCopy.name} — ${f.dpCopy.line}`,
          ],
          evidence: ['day_master', 'elements'],
        },
    conflict: p
      ? {
          paragraphs: [
            `Friction starts where their ${elName(p.dmElement, 'en').toLowerCase()} energy ${EN_REL_VERB[relationOf(p.dmElement, f.dmElement)]('you')}. Two different grains meet there, so the same event makes one person push their way and the other hold their own tempo.`,
            join(
              `Their chart is heaviest in ${elName(p.strongest, 'en')} (${p.strongestCount}); yours in ${elName(f.strongest, 'en')} (${f.strongestCount}).`,
              p.strongest === f.strongest
                ? 'The same element doubles, so two stubborn answers meet and yielding comes late. Do not leave decisions open — agree who closes each one.'
                : 'Different elements set each other off, so practise not reading their tone through your own standard.',
            ),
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
        'When you are tired, your words thin out. Read quiet as recharging, not as rejection.',
        `Where your elements meet (${elName(f.strongest, 'en')} and ${p ? elName(p.strongest, 'en') : elName(officerEl, 'en')}), move together regularly to ease the friction.`,
        'When a decision is postponed, agree to bring it back within a day so nothing gathers underneath.',
      ],
      evidence: ['day_master', 'elements', 'ten_gods'],
    },
    year_overview: {
      paragraphs: [
        `2027 is the year of Jeongmi (丁未) — Fire in the sky, Earth on the ground. For your Day Master (${f.dmHanja}), Fire arrives as ${EN_RELATION_SHORT[fireRel]} and Earth as ${EN_RELATION_SHORT[earthRel]}.`,
        `Both arrive together through the year, so the centre of 2027 is ${yearCentre}. ${luckDirLine}`,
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
        `The element that backs your Day Master is ${elName(resourceEl, 'en').toLowerCase()} energy, strongest in ${opportunityMonths}.`,
        'Place important interviews, contracts and launches inside those months. Even in a strong month, avoid expanding without preparation and finish one thing before opening the next.',
      ],
      evidence: ['elements', 'luck'],
    },
    caution: {
      paragraphs: [
        `The element that presses on your Day Master is ${elName(officerEl, 'en').toLowerCase()} energy, strongest in ${cautionMonths}.`,
        `${cautionTip} A caution month does not mean doing nothing. Trim commitments and look after your body first — the month passes without strain.`,
      ],
      evidence: ['elements', 'day_master'],
    },
  };
  return sections;
}

// ============================================================================
// Japanese
// ============================================================================

const JA_GOD_GLOSS: Record<TenGodKey, string> = {
  bigyeon: '自分と同じ気',
  geopjae: '場を動かす大胆な気',
  siksin: 'おだやかに出る才能',
  sanggwan: '枠を破る表現',
  pyeonjae: '広く巡るお金と機会',
  jeongjae: 'こつこつ稼いで守るお金',
  pyeongwan: '圧の中で鍛えられる力',
  jeonggwan: '責任と秩序',
  pyeonin: '人と違う学びと直感',
  jeongin: '学びと支え',
};

const JA_RELATION_SHORT: Record<Relation, string> = {
  same: '同じ気',
  resource: '自分を支える気',
  output: '自分が外へ出す気',
  officer: '自分を押さえる気',
  wealth: '自分が手に取る気',
};

const JA_RELATION: Record<Relation, string> = {
  same: '自分の気がそのまま重なって表れる時期です。自分の名で押し出したいことを選ぶとよいでしょう。',
  resource: '学びや資格、後ろで助けてくれる人が付く時期です。',
  output: '作ること、表現することが進む時期です。使いすぎないよう分けて使ってください。',
  officer: '責任と圧が増える時期です。耐えるより、基準を決めて引き受けるものだけを選ぶと、かえって立場が上がります。',
  wealth: '手に入れたいものが目に入る時期です。機会を取りますが、守るための規則も一緒に決めてください。',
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
    ? `通変星（日干とほかの文字の関係を表す十の星）では${f.topGods
        .map((g) => `${g.copy.name}（${JA_GOD_GLOSS[g.key]}）${g.count}個`)
        .join('、')}が目立ちます。`
    : '';
  const dpLine = `日柱（生まれた日の二字）は${f.dpCopy.name} — ${f.dpCopy.line}`;

  const officerLine =
    f.officer > 0
      ? `関係では責任と礼儀を先に見ます。官星（自分を律する責任の星）が${f.officer}個あるので、相手が信頼を示したときに心が開き、言葉より続く行動が長く残ります。`
      : '関係を枠に当てはめるより楽な間柄を求めます。官星（責任の星）がないので、頼り方が違うとさみしさがたまりやすいです。';
  const wealthLoveLine =
    f.wealth > 0
      ? `財星（相手に気持ちを使う星）が${f.wealth}個あり、好きな人には惜しまず使うほうです。先に全部出して疲れないよう、速さを合わせてください。`
      : '財星（相手に気持ちを使う星）がなく、自分から踏み込むより相手が近づいてきたときに心が動きます。表現をもう少し足してみてください。';
  const peerLoveLine =
    f.peer > 0
      ? `比肩・劫財（自分と同じ気）が${f.peer}個あり、友だちのように気楽な間柄に惹かれます。頑固さがぶつかったときは、一拍おく会話が薬になります。`
      : '比肩・劫財（自分と同じ気）がなく、相手の形に合わせやすいです。望みは言葉にして先に伝えてください。';

  const luckDirLine =
    f.luckDirection === 'forward'
      ? '大運は順行で、新しく開くほうへ動くときに力が乗ります。'
      : '大運は逆行で、身につけてきたものを整え、磨くときに力が乗ります。';
  const luckDirFirst =
    f.luckDirection === 'forward'
      ? '大運（10年ごとに変わる大きな運の流れ）は順行で、新しく開くほうへ動くときに力が乗ります。'
      : '大運（10年ごとに変わる大きな運の流れ）は逆行で、身につけてきたものを整え、磨くときに力が乗ります。';
  const firstCycle = f.cycles[0];
  const luckStartText = f.luckStartMonths > 0 ? `${f.luckStartYears}歳${f.luckStartMonths}か月` : `${f.luckStartYears}歳`;

  const resourceEl = elementGenerating(f.dmElement);
  const officerEl = elementControlling(f.dmElement);
  const resourceName = elName(resourceEl, 'ja');
  const officerName = elName(officerEl, 'ja');
  const opportunityMonths = JA_MONTHS[resourceEl];
  const cautionMonths = JA_MONTHS[officerEl];
  const fireRel = relationOf('fire', f.dmElement);
  const earthRel = relationOf('earth', f.dmElement);

  const strengthTip = `自分を助ける${resourceName}の気が強まる${opportunityMonths}に、大事な用事を置くとよいでしょう。`;
  const cautionTip = `反対に${officerName}の気が強まる${cautionMonths}は、大きな決断を延ばして体を先に休めてください。`;

  const seasonText = (seasonEl: ElementKey, extraEl: ElementKey, seasonName: string, advice: string): string[] => {
    const a = f.counts[seasonEl];
    const b = f.counts[extraEl];
    return [
      `${seasonName}。この区切りは${elName(seasonEl, 'ja')}の気と${elName(extraEl, 'ja')}の気が一緒に上がります。自分の命式には${elName(seasonEl, 'ja')}${a}個、${elName(extraEl, 'ja')}${b}個があります。`,
      join(advice, a === 0 ? elAbsent(seasonEl, 'ja') : ''),
    ];
  };

  const wealthHead =
    f.wealth > 0
      ? `財星（お金と結果の星）が${f.wealth}個あります。`
      : '財星（お金と結果の星）はありません。お金は一度に大きく入るより、手に馴染んだ仕事からゆっくり積み上がる流れです。稼ぎの種を先にまいてください。';

  const yearCentre =
    fireRel === 'officer' || earthRel === 'officer'
      ? '責任が増して予定が詰まる流れ'
      : fireRel === 'wealth' || earthRel === 'wealth'
        ? '手に入れて扱うことが集まる流れ'
        : '表に出して作り出す流れ';

  const sections: Record<string, SectionBody> = {
    temperament: {
      paragraphs: [
        `${dm}の日干（自分を表す中心の一字）は「${f.dmCopy.epithet}」のほうへ傾きます。${f.dmCopy.body[0]}`,
        `${f.dmCopy.body[1]}`,
        join(`五行（木・火・土・金・水の五つの気）は全${f.total}文字のうち${strongName}が${f.strongestCount}個（${f.strongestPct}%）で最も多く、${missingText}`, elStrong(f.strongest, 'ja'), godLine, dpLine),
      ],
      evidence: ['day_master', 'elements', 'ten_gods'],
    },
    love: {
      paragraphs: [
        join(officerLine, wealthLoveLine),
        join(
          peerLoveLine,
          `五行では${strongName}の気が${f.strongestCount}個で最も多いです。${strongName}のほうに気が寄っているぶん、関係でもこの形が先に出ます。相手が違う形で返してきても、焦らないほうがよいでしょう。`,
        ),
      ],
      evidence: ['ten_gods', 'elements'],
    },
    wealth: {
      paragraphs: [
        join(
          wealthHead,
          f.jeongjae > 0 ? `正財（こつこつ稼いで守るお金）が${f.jeongjae}個あり、こつこつ稼ぐ形が体に合います。` : '',
          f.pyeonjae > 0 ? `偏財（広く巡るお金と機会）が${f.pyeonjae}個あり、機会が広く巡るほうにも目が向きます。` : '',
          f.topGods[0] ? `${f.topGods[0].copy.name} — ${f.topGods[0].copy.line}` : '',
        ),
        join(
          elStrong(f.strongest, 'ja'),
          f.missing.length ? elAbsent(f.missing[0], 'ja') : '',
          f.output > 0
            ? `食傷（表現と才能の星）が${f.output}個あり、腕をお金に変える道があります。`
            : '食傷（表現と才能の星）がなく、腕をお金に変える練習が必要です。',
          strengthTip,
        ),
      ],
      evidence: ['ten_gods', 'elements'],
    },
    career: {
      paragraphs: [
        `仕事ではどんな形が力になるかを、通変星の数から先に見ます。官星（責任・秩序の星）${f.officer}個、食傷（表現・才能の星）${f.output}個、印星（学び・支えの星）${f.resource}個です。${f.topGods.map((g) => g.copy.line).join(' ')}`,
        join(
          `${f.dmCopy.title}の日干は「${f.dmCopy.keywords.join('・')}」の形で働きます。`,
          luckDirFirst,
          firstCycle
            ? `${firstCycle.startAge}歳ごろ始まる最初の大運${firstCycle.label}は${elName(firstCycle.element, 'ja')}の気が入る時期です。${JA_RELATION_SHORT[firstCycle.relation]}なので、この時期の仕事は${elName(firstCycle.element, 'ja')}の気が強い分野と重なると長続きします。`
            : '',
        ),
      ],
      evidence: ['ten_gods', 'day_master', 'luck'],
    },
    luck_10y: {
      paragraphs: [
        `${luckDirLine} 大運は${luckStartText}ごろ始まり、10年ごとに変わります。`,
        ...f.cycles.map(
          (c) =>
            `${c.startAge}〜${c.endAge}歳の${c.label}大運は${elName(c.element, 'ja')}の気が入る10年です。${JA_RELATION_SHORT[c.relation]} — ${JA_RELATION[c.relation]}`,
        ),
      ],
      evidence: ['luck', 'day_master'],
    },
    chemistry: p
      ? {
          paragraphs: [
            `二人の日干（中心の一字）は、自分が${f.dmHanja}（${elName(f.dmElement, 'ja')}）、相手が${p.dmHanja}（${elName(p.dmElement, 'ja')}）です。自分の${elName(f.dmElement, 'ja')}の気から見ると相手は「${JA_RELATION_SHORT[relationOf(f.dmElement, p.dmElement)]}」、相手から見ると自分は「${JA_RELATION_SHORT[relationOf(p.dmElement, f.dmElement)]}」にあたります。惹かれ合いはここから先に生まれます。`,
            join(
              `五行を見比べると、自分の命式は${elName(f.strongest, 'ja')}${f.strongestCount}個、相手は${elName(p.strongest, 'ja')}${p.strongestCount}個で、重みの中心が違います。`,
              f.missing.length
                ? f.missing.filter((e) => p.counts[e] > 0).length > 0
                  ? `自分にない${f.missing.filter((e) => p.counts[e] > 0).map((e) => elName(e, 'ja')).join('・')}の気を相手が${f.missing.filter((e) => p.counts[e] > 0).map((e) => p.counts[e]).join('・')}個持っていて、お互いに足りないところを補い合う間柄です。`
                  : `自分にない${f.missing.map((e) => elName(e, 'ja')).join('・')}の気は相手にもありません。同じ欠けを二人で補っていくとよいでしょう。`
                : 'どちらも五行がそろっており、互いの形に似ていきやすいです。',
              `通変星は自分が${f.topGods.map((g) => `${g.copy.name}（${JA_GOD_GLOSS[g.key]}）${g.count}個`).join('、')}、相手が${p.topGods.map((g) => `${g.copy.name}${p.gods[g.key]}個`).join('、')}を中心にしています。`,
            ),
          ],
          evidence: ['day_master', 'elements', 'ten_gods'],
        }
      : {
          paragraphs: [
            '相手の命式が一緒に入っていないため、自分の命式から見える関係の形だけを読みます。',
            `${dm}の日干は、関係の中で「${JA_RELATION_SHORT[relationOf(f.dmElement, f.dmElement)]}」として出ます。${f.dpCopy.name} — ${f.dpCopy.line}`,
          ],
          evidence: ['day_master', 'elements'],
        },
    conflict: p
      ? {
          paragraphs: [
            `ぶつかりやすい点は、相手の${elName(p.dmElement, 'ja')}の気が自分にとって「${JA_RELATION_SHORT[relationOf(p.dmElement, f.dmElement)]}」として働くところから始まります。違う気が出会う場所なので、同じ出来事でも、相手は自分のやり方で押し、自分は自分の速さを守ろうとします。`,
            join(
              `相手の命式は${elName(p.strongest, 'ja')}が${p.strongestCount}個で最も多く、自分の${elName(f.strongest, 'ja')}${f.strongestCount}個と比べると、`,
              p.strongest === f.strongest
                ? '同じ気が重なって頑固さがぶつかると譲るのが遅れます。決めることを先延ばしにせず、どちらが締めるかを決めておきましょう。'
                : '違う気が互いを刺激し合うので、相手の言い方を自分の基準で解釈しない練習が要ります。',
            ),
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
        `二人の五行（${strongName}・${p ? elName(p.strongest, 'ja') : officerName}）が交わる点は、定期的に一緒に体を動かすことでほぐれます。`,
        '決めることを先延ばしにするときは、一日以内にまた出す約束を決めておくと、さみしさが積み上がりません。',
      ],
      evidence: ['day_master', 'elements', 'ten_gods'],
    },
    year_overview: {
      paragraphs: [
        `2027年は丁未（ひのと・ひつじ）の年です。天の丁は火、地の未は土です。自分の日干${dm}にとって、火は${JA_RELATION_SHORT[fireRel]}、土は${JA_RELATION_SHORT[earthRel]}になります。`,
        `年の気が${JA_RELATION_SHORT[fireRel]}と${JA_RELATION_SHORT[earthRel]}として重なって入るため、一年の中心には${yearCentre}が置かれます。${luckDirLine}`,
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
        `自分の日干${dm}を支える気は${resourceName}です。2027年では${opportunityMonths}がその時期にあたります。`,
        `大事な面接や契約、発表はこの月の中に置いてください。気がよい月でも準備のない拡大は避け、一度に一つずつ終えるほうが残ります。`,
      ],
      evidence: ['elements', 'luck'],
    },
    caution: {
      paragraphs: [
        `自分の日干${dm}を押さえる気は${officerName}です。2027年では${cautionMonths}がその時期です。`,
        `${cautionTip} 気をつけたい月でも、何もしないという意味ではありません。約束を減らし、早めに休めば無理なく過ぎます。`,
      ],
      evidence: ['elements', 'day_master'],
    },
  };
  return sections;
}

// ============================================================================
// Assembly
// ============================================================================

function sampleTitle(
  f: SampleFacts,
  p: SampleFacts | null,
  productId: ProductId,
  lang: Lang,
): { title: string; oneLine: string; summary: string } {
  const fireRel = relationOf('fire', f.dmElement);
  const earthRel = relationOf('earth', f.dmElement);
  const resourceEl = elementGenerating(f.dmElement);
  const dmHanjaKo = `${f.dmHanja}(${f.dmKo})`;
  const dmHanjaJa = `${f.dmHanja}（${f.dmJa}）`;

  if (lang === 'ko') {
    switch (productId) {
      case 'newyear2027':
        return {
          title: `2027년의 흐름 — ${dmHanjaKo} 일간`,
          oneLine: `불과 흙이 함께 들어오는 해예요. ${f.dmCopy.keywords[0]}을 밀어볼 ${koSubj(KO_MONTHS[resourceEl])} 핵심이에요.`,
          summary: `2027년은 정미(丁未), 불과 흙이 겹치는 해예요. ${dmHanjaKo} 일간에게 불은 ${KO_RELATION[fireRel]}, 흙은 ${KO_RELATION[earthRel]}으로 들어와요. 기운이 실리는 달에 중요한 일을 배치하고, 누르는 기운이 드는 달에는 몸을 먼저 챙기세요.`,
        };
      case 'couple':
        return {
          title: `두 사주 사이 — ${f.dmCopy.title} · ${p ? p.dmCopy.title : '상대'}`,
          oneLine: `${f.dmHanja}·${p ? p.dmHanja : '—'}의 관계로 보는 케미와 부딪히는 지점.`,
          summary: `두 사람의 일간(중심 글자) ${f.dmHanja}·${p ? p.dmHanja : '—'}를 나란히 놓고 오행의 무게와 십신 구성을 견줬어요. 끌림이 먼저 생기는 자리와, 같은 상황에서 서로 다르게 반응하는 지점을 담았어요.`,
        };
      case 'bundle':
        return {
          title: `${f.dmCopy.title}의 10년, 그리고 2027년`,
          oneLine: '종합 리포트 다섯 편과 2027년의 흐름을 한 권에 담았어요.',
          summary: `${dmHanjaKo} 일간 — ${f.dmCopy.title}. ${f.dmCopy.epithet}. 타고난 기질부터 연애·돈·일, 10년 대운(운의 흐름)을 지나 2027년 달별 흐름까지 이어서 읽어요.`,
        };
      case 'full':
      default:
        return {
          title: `${f.dmCopy.title} — ${f.dpCopy.name}`,
          oneLine: `In one line: ${f.dmCopy.epithet}. A chart built on ${f.dmCopy.keywords.join('·')}.`,
          summary: `${dmHanjaKo} 일간(나를 나타내는 중심 글자)은 ${f.dmCopy.epithet} 쪽으로 기울어요. 오행은 ${elName(f.strongest, 'ko')} ${f.strongestCount}개로 가장 많고 ${f.missing.length ? `${f.missing.map((e) => elName(e, 'ko')).join('·')} 기운이 비어 있어요` : '다섯 기운이 고루 있어요'}. 성향부터 연애·돈·일, 10년 대운까지 한 흐름으로 읽어요.`,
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
          oneLine: 'Chemistry and friction, read from the two Day Masters and their elements.',
          summary: `Two charts laid side by side: ${f.dmHanja} and ${p ? p.dmHanja : '—'} compared by element weight and ten-god makeup. Where the attraction starts, and where the same moment meets two different reactions.`,
        };
      case 'bundle':
        return {
          title: `${f.dmCopy.title}: the next decade and 2027`,
          oneLine: 'Five Full Saju Report sections and the 2027 year ahead in one volume.',
          summary: `The ${f.dmRoman} Day Master — ${f.dmCopy.title}, ${f.dmCopy.epithet.toLowerCase()}. From temperament through love, money, work and the luck cycle, on into the month-by-month shape of 2027.`,
        };
      case 'full':
      default:
        return {
          title: `${f.dmCopy.title} — ${f.dpCopy.name}`,
          oneLine: `In one line: ${f.dmCopy.epithet}. A chart built on ${f.dmCopy.keywords.join(', ').toLowerCase()}.`,
          summary: `Your Day Master (the centre of your chart) is ${f.dmHanja} (${f.dmRoman}). ${f.dmCopy.epithet}. ${elName(f.strongest, 'en')} is heaviest at ${f.strongestCount}${f.missing.length ? `, with no ${f.missing.map((e) => elName(e, 'en').toLowerCase()).join(' or ')} in the chart` : ', with all five elements present'}. A plain-language read from temperament through love, money, work and the ten-year luck cycle.`,
        };
    }
  }

  switch (productId) {
    case 'newyear2027':
      return {
        title: `${f.dmHanja}の日干で読む2027年`,
        oneLine: `火と土が一緒に入る年 — ${JA_MONTHS[resourceEl]}が要になります。`,
        summary: `2027年は丁未（ひのと・ひつじ）で、火と土が重なる年です。${dmHanjaJa}の日干にとって火は${JA_RELATION_SHORT[fireRel]}、土は${JA_RELATION_SHORT[earthRel]}として入ります。気が乗る月に大事なことを置き、押さえる気の月には体を先に整えてください。`,
      };
    case 'couple':
      return {
        title: `二人の命式 — ${f.dmCopy.title}と${p ? p.dmCopy.title : '相手'}`,
        oneLine: `${f.dmHanja}と${p ? p.dmHanja : '—'}の関係から見る相性とぶつかる点。`,
        summary: `二人の日干（中心の一字）${f.dmHanja}と${p ? p.dmHanja : '—'}を並べ、五行の重さと通変星の構成を見比べました。惹かれ合いが先に生まれる場所と、同じ場面で互いに違う反応をする点をあわせて入れています。`,
      };
    case 'bundle':
      return {
        title: `${f.dmCopy.title}の10年、そして2027年`,
        oneLine: '総合レポート五編と2027年の流れを一冊にまとめました。',
        summary: `${dmHanjaJa}の日干 — ${f.dmCopy.title}。${f.dmCopy.epithet}。生まれ持った気質から恋愛・お金・仕事、大運（10年ごとに変わる運の流れ）を通り、2027年の月ごとの流れまで続けて読みます。`,
      };
    case 'full':
    default:
      return {
        title: `${f.dmCopy.title} — ${f.dpCopy.name}`,
        oneLine: `ひと言でいえば「${f.dmCopy.epithet}」。${f.dmCopy.keywords.join('・')}の形で立つ命式です。`,
        summary: `${dmHanjaJa}の日干（自分を表す中心の一字）は「${f.dmCopy.epithet}」のほうへ傾きます。五行は${elName(f.strongest, 'ja')}が${f.strongestCount}個で最も多く、${f.missing.length ? `${f.missing.map((e) => elName(e, 'ja')).join('・')}の気が欠けています` : '五つの気がそろっています'}。気質から恋愛・お金・仕事、10年の大運まで一つの流れで読みます。`,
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
        ? {
            text: `${koSubj(elName(f.strongest, 'ko'))} ${f.strongestCount}개(${f.strongestPct}%)로 가장 많은 기운이에요. 이 결이 필요한 자리에서 존재감이 분명해져요.`,
            evidence: ['elements'],
          }
        : lang === 'en'
          ? {
              text: `${elName(f.strongest, 'en')} at ${f.strongestCount} (${f.strongestPct}%) is the heaviest current — your presence is clearest wherever that grain is needed.`,
              evidence: ['elements'],
            }
          : {
              text: `${elName(f.strongest, 'ja')}の気が${f.strongestCount}個（${f.strongestPct}%）で最も多く、その形が求められる場で存在感がはっきりします。`,
              evidence: ['elements'],
            };
    items.push(extra);
    if (f.topGods[0]) {
      const g = f.topGods[0];
      items.push({
        text:
          lang === 'ko'
            ? `${g.copy.name}(${KO_GOD_GLOSS[g.key]}) ${g.count}개의 결이 움직일 때 판단이 또렷해져요. ${g.copy.line}`
            : lang === 'en'
              ? `Decisions sharpen when the ${g.copy.name} grain (${g.count}) is at work. ${g.copy.line}`
              : `${g.copy.name}${g.count}個の形が働くとき、判断がはっきりします。${g.copy.line}`,
        evidence: ['ten_gods'],
      });
    }
  } else {
    const extra: ReportPoint = f.missing.length
      ? lang === 'ko'
        ? {
            text: `${koSubj(elName(f.missing[0], 'ko'))} 비어 있어요. 그 결을 의식적으로 곁에 두지 않으면 한쪽으로 기울기 쉬워요.`,
            evidence: ['elements'],
          }
        : lang === 'en'
          ? {
              text: `With ${elName(f.missing[0], 'en').toLowerCase()} missing, things tip to one side unless you keep that grain near you on purpose.`,
              evidence: ['elements'],
            }
          : {
              text: `${elName(f.missing[0], 'ja')}の気が欠けているので、その形を意識してそばに置かないと片方に傾きやすいです。`,
              evidence: ['elements'],
            }
      : lang === 'ko'
        ? {
            text: `${koSubj(elName(f.strongest, 'ko'))} ${f.strongestCount}개로 강해요. 이 결이 지나치면 고집이나 서두름으로 드러나요.`,
            evidence: ['elements'],
          }
        : lang === 'en'
          ? {
              text: `${elName(f.strongest, 'en')} at ${f.strongestCount} is strong; when it overruns, it shows as stubbornness or haste.`,
              evidence: ['elements'],
            }
          : {
              text: `${elName(f.strongest, 'ja')}${f.strongestCount}個の気が強く、行きすぎると頑固さや焦りとして出ます。`,
              evidence: ['elements'],
            };
    items.push(extra);
    if (f.cycles.length > 0) {
      const c = f.cycles[0];
      items.push({
        text:
          lang === 'ko'
            ? `${c.startAge}세쯤 ${c.label} 대운이 들어오면 ${koSubj(elName(c.element, 'ko'))} 더해져요. 이때부터는 ${KO_LUCK_REL[c.relation]}`
            : lang === 'en'
              ? `Around age ${c.startAge}, the ${c.label} cycle brings ${elName(c.element, 'en').toLowerCase()} in. ${EN_RELATION[c.relation]}`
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
  const strongName = elName(f.strongest, 'ko');
  const resourceName = elName(resourceEl, 'ko');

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
        `${f.dmHanja}(${f.dmKo}) 일간(나를 나타내는 중심 글자)은 관계에서 ${f.officer > 0 ? '관성(책임의 별)의 결대로 책임과 예의를 먼저 봐요' : '틀에 맞추기보다 편안한 거리를 먼저 느껴요'}. 상대가 꾸준히 신뢰를 보여 줄 때 마음이 열리고, 말보다 행동이 오래 남아요.`,
        f.wealth > 0
          ? `재성(마음을 쓰는 별)이 ${f.wealth}개 있어 좋아하는 사람에게 아낌없이 쓰는 편이에요. 먼저 다 주고 지치지 않게 내 몫도 남겨 두세요. ${koSubj(strongName)} ${f.strongestCount}개로 강해 감정이 앞설 때는 하루 묵혀 말하는 게 약이 돼요.`
          : `재성(마음을 쓰는 별)이 없어 상대가 다가와 줄 때 마음이 움직여요. 원하는 것을 한 문장으로 먼저 말해 보세요. ${koSubj(strongName)} ${f.strongestCount}개라 내 결이 앞서는 만큼 상대의 속도를 기다려 주면 좋아요.`,
      ],
      money: [
        join(
          f.wealth > 0 ? `재성(돈과 결과의 별)은 ${f.wealth}개예요.` : '',
          f.jeongjae > 0 ? `정재(꾸준히 버는 돈)가 ${f.jeongjae}개라 꾸준히 벌어 지키는 방식이 몸에 맞아요.` : '',
          f.pyeonjae > 0 ? `편재(넓게 오는 돈)가 ${f.pyeonjae}개라 기회가 넓게 오가는 쪽도 함께 봐요.` : '',
          f.wealth === 0 ? '재성이 없어 돈은 손에 익은 일에서 천천히 쌓여요. 씨앗을 먼저 심는 쪽이 맞아요.' : '',
        ),
        join(
          KO_MONEY_TIP[f.strongest],
          f.output > 0 ? `식신·상관(표현과 재능의 별)이 ${f.output}개라 재주를 돈으로 바꾸는 길이 있어요.` : '',
          `${koSubj(resourceName)} 드는 ${KO_MONTHS[resourceEl]}에 중요한 지출이나 계약을 배치하세요.`,
        ),
      ],
      work: [
        `관성(책임의 별) ${f.officer}개, 식신·상관(표현의 별) ${f.output}개, 인성(배움의 별) ${f.resource}개예요. ${f.topGods.map((g) => KO_CAREER[g.key]).join(' ')}`,
        join(
          f.luckDirection === 'forward' ? '대운은 순행이라 새로 열리는 쪽에 힘이 실려요.' : '대운은 역행이라 익혀 온 것을 다듬을 때 힘이 실려요.',
          f.cycles[0] ? `${f.cycles[0].startAge}세쯤 ${f.cycles[0].label} 대운은 ${KO_LUCK_REL[f.cycles[0].relation]}` : '',
          `이직이나 새 일은 ${koSubj(resourceName)} 드는 ${KO_MONTHS[resourceEl]}에 움직이면 한결 수월해요.`,
        ),
      ],
      year: [
        `2027년 정미(丁未)는 불과 흙의 해예요. ${f.dmHanja} 일간에게 불은 ${KO_RELATION[relationOf('fire', f.dmElement)]}, 흙은 ${KO_RELATION[relationOf('earth', f.dmElement)]}으로 들어와요.`,
        `힘이 실리는 달은 ${KO_MONTHS[resourceEl]}, 조심할 달은 ${KO_MONTHS[officerEl]}이에요. 좋은 달에 중요한 일을 배치하고, 무거운 달에는 약속을 줄이고 몸을 먼저 챙기세요.`,
      ],
      energy: [
        `오행은 ${strongName} ${f.strongestCount}개(${f.strongestPct}%)로 가장 많고 ${f.missing.length ? `${f.missing.map((e) => elName(e, 'ko')).join('·')} 기운이 비어 있어요` : '다섯 기운이 고루 있어요'}. ${elStrong(f.strongest, 'ko')}`,
        `지칠 때는 ${f.dmCopy.title}의 결을 거꾸로 쓰지 말고 ${resourceName} 기운을 곁에 두세요. ${elAbsent(resourceEl, 'ko')} 잠은 평소보다 삼십 분 먼저 재우는 것만으로 회복이 달라져요.`,
      ],
      general: [
        `${f.dmHanja}(${f.dmKo}) 일간(나를 나타내는 중심 글자)은 "${f.dmCopy.epithet}" 쪽으로 기울어요. ${f.dmCopy.body[1]}`,
        '이 질문에 바로 답하기에는 주제가 조금 넓어요. 연애, 돈, 일, 2027년 운세 중 하나로 물어보시면 이 사주에 맞춰 더 구체적으로 풀어 드릴게요.',
      ],
    };
    return { answer: ko[topic].join('\n\n'), evidenceTags: evidenceByTopic[topic] };
  }

  if (lang === 'en') {
    const en: Record<Topic, string[]> = {
      love: [
        `As the ${f.dmRoman} Day Master (the centre of your chart), you meet relationships ${f.officer > 0 ? 'through the officer stars — responsibility and courtesy come first' : 'without a frame — ease and space come first'}. You open up when the other person is consistently reliable, and action stays with you longer than words.`,
        f.wealth > 0
          ? `With ${f.wealth} wealth star${f.wealth > 1 ? 's' : ''}, you give generously to someone you like. Keep some back for yourself so you do not give everything first and tire. ${elName(f.strongest, 'en')} at ${f.strongestCount} runs strong — when emotion rises, sleeping on your words for a day helps.`
          : `With no wealth star, you move when the other person comes toward you. Say one sentence about what you want first. ${elName(f.strongest, 'en')} at ${f.strongestCount} leads your chart, so waiting for their tempo will smooth things.`,
      ],
      money: [
        join(
          f.wealth > 0 ? `You have ${f.wealth} wealth star${f.wealth === 1 ? '' : 's'}.` : '',
          f.jeongjae > 0 ? `Direct Wealth (steady money you earn and keep) at ${f.jeongjae} suits earning steadily.` : '',
          f.pyeonjae > 0 ? `Indirect Wealth (money and chances across a wide field) at ${f.pyeonjae} adds a feel for opportunities.` : '',
          f.wealth === 0 ? 'With no wealth star, money builds slowly through work already at hand. Plant the seed first.' : '',
        ),
        join(
          elStrong(f.strongest, 'en'),
          f.output > 0 ? `Your ${f.output} output star${f.output > 1 ? 's' : ''} (talent you send out) let you turn craft into money.` : '',
          `Put important spending or contracts in ${EN_MONTHS[resourceEl]}, when ${elName(resourceEl, 'en').toLowerCase()} supports you.`,
        ),
      ],
      work: [
        `Officer stars (responsibility) ${f.officer}, output stars (talent you send out) ${f.output}, resource stars (learning and support) ${f.resource}. ${f.topGods.map((g) => g.copy.line).join(' ')}`,
        join(
          f.luckDirection === 'forward' ? 'Your luck cycle runs forward, so momentum comes from what is opening.' : 'Your luck cycle runs backward, so momentum comes from refining what you carry.',
          f.cycles[0] ? `The ${f.cycles[0].label} cycle from about age ${f.cycles[0].startAge}. ${EN_RELATION[f.cycles[0].relation]}` : '',
          `A move or new role goes easier in ${EN_MONTHS[resourceEl]}, when ${elName(resourceEl, 'en').toLowerCase()} arrives.`,
        ),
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
        `Your ${f.dmHanja} Day Master (the centre of your chart) leans toward ${f.dmCopy.epithet.toLowerCase()}. ${f.dmCopy.body[1]}`,
        'That question is a little broad to answer straight away. Ask about love, money, work or 2027 specifically and I can draw a sharper answer from this chart.',
      ],
    };
    return { answer: en[topic].join('\n\n'), evidenceTags: evidenceByTopic[topic] };
  }

  const ja: Record<Topic, string[]> = {
    love: [
      `${f.dmHanja}（${f.dmJa}）の日干（自分を表す中心の一字）は、関係の中で${f.officer > 0 ? '官星（責任の星）の形どおり、責任と礼儀を先に見ます' : '枠に当てはめるより、楽な間を先に感じます'}。相手が続けて信頼を示したときに心が開き、言葉より行動が長く残ります。`,
      f.wealth > 0
        ? `財星（相手に気持ちを使う星）が${f.wealth}個あり、好きな人には惜しまず使うほうです。先に全部出して疲れないよう、自分の分も残してください。${elName(f.strongest, 'ja')}の気が${f.strongestCount}個と強く、感情が先に立つときは一日置いてから言葉にすると効きます。`
        : `財星（相手に気持ちを使う星）がなく、相手が近づいてきたときに心が動きます。望みを一文で先に伝えてみてください。${elName(f.strongest, 'ja')}の気が${f.strongestCount}個あり自分の形が先に出るぶん、相手の速さを待つとよいでしょう。`,
    ],
    money: [
      join(
        f.wealth > 0 ? `財星（お金と結果の星）は${f.wealth}個です。` : '',
        f.jeongjae > 0 ? `正財（こつこつ稼いで守るお金）が${f.jeongjae}個あり、こつこつ稼ぐ形が体に合います。` : '',
        f.pyeonjae > 0 ? `偏財（広く巡るお金と機会）が${f.pyeonjae}個あり、機会が広く巡るほうにも目が向きます。` : '',
        f.wealth === 0 ? '財星がなく、お金は手に馴染んだ仕事からゆっくり積み上がります。種を先にまくほうが合います。' : '',
      ),
      join(
        elStrong(f.strongest, 'ja'),
        f.output > 0 ? `食傷（表現と才能の星）が${f.output}個あり、腕をお金に変える道があります。` : '',
        `${elName(resourceEl, 'ja')}の気が入る${JA_MONTHS[resourceEl]}に大事な支出や契約を置いてください。`,
      ),
    ],
    work: [
      `官星（責任・秩序の星）${f.officer}個、食傷（表現・才能の星）${f.output}個、印星（学び・支えの星）${f.resource}個です。${f.topGods.map((g) => g.copy.line).join(' ')}`,
      join(
        f.luckDirection === 'forward' ? '大運は順行で、新しく開くほうに力が乗ります。' : '大運は逆行で、身につけてきたものを整えるときに力が乗ります。',
        f.cycles[0] ? `${f.cycles[0].startAge}歳ごろの${f.cycles[0].label}大運は${JA_RELATION[f.cycles[0].relation]}` : '',
        `転職や新しい仕事は${elName(resourceEl, 'ja')}の気が入る${JA_MONTHS[resourceEl]}に動くと進みやすいです。`,
      ),
    ],
    year: [
      `2027年は丁未（ひのと・ひつじ）で、火と土の年です。${f.dmHanja}の日干にとって火は${JA_RELATION_SHORT[relationOf('fire', f.dmElement)]}、土は${JA_RELATION_SHORT[relationOf('earth', f.dmElement)]}です。`,
      `力が乗る月は${JA_MONTHS[resourceEl]}、気をつけたい月は${JA_MONTHS[officerEl]}です。よい月に大事なことを置き、重い月は約束を減らして体を先に整えてください。`,
    ],
    energy: [
      `五行は${elName(f.strongest, 'ja')}${f.strongestCount}個（${f.strongestPct}%）で最も多く、${f.missing.length ? `${f.missing.map((e) => elName(e, 'ja')).join('・')}の気が欠けています` : '五つの気がそろっています'}。${elStrong(f.strongest, 'ja')}`,
      `疲れたときは${f.dmCopy.title}の形を逆に使わず、${elName(resourceEl, 'ja')}の気をそばに置いてください。${elAbsent(resourceEl, 'ja')} 睡眠は普段より三十分早く寝るだけでも回復が変わります。`,
    ],
    general: [
      `${f.dmHanja}（${f.dmJa}）の日干（自分を表す中心の一字）は「${f.dmCopy.epithet}」のほうへ傾きます。${f.dmCopy.body[1]}`,
      'この質問だけでは少し幅が広いです。恋愛、お金、仕事、2027年の運勢のどれかで聞いていただければ、この命式に合わせてもう少し具体的に読みます。',
    ],
  };
  return { answer: ja[topic].join('\n\n'), evidenceTags: evidenceByTopic[topic] };
}

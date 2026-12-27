export type Lang = 'ko' | 'en' | 'ja';

export type ElementKey = 'wood' | 'fire' | 'earth' | 'metal' | 'water';

export type YinYang = 'yang' | 'yin';

export type PillarKey = 'year' | 'month' | 'day' | 'hour';

export type CalendarType = 'solar' | 'lunar';

export type Gender = 'male' | 'female';

export type TenGodKey =
  | 'bigyeon'
  | 'geopjae'
  | 'siksin'
  | 'sanggwan'
  | 'pyeonjae'
  | 'jeongjae'
  | 'pyeongwan'
  | 'jeonggwan'
  | 'pyeonin'
  | 'jeongin';

export interface City {
  id: string;
  ko: string;
  en: string;
  ja: string;
  countryKo: string;
  countryEn: string;
  countryJa: string;
  tz: string;
  lon: number;
  lat: number;
  isKorea: boolean;
}

export interface BirthInput {
  nickname: string;
  calendar: CalendarType;
  isLeapMonth: boolean;
  year: number;
  month: number;
  day: number;
  cityId: string;
  timeKnown: boolean;
  hour: number;
  minute: number;
  gender: Gender;
}

export interface StemChar {
  ko: string;
  hanja: string;
  roman: string;
  /** Japanese reading of the stem, e.g. 甲 → きのえ */
  ja: string;
  element: ElementKey;
  yinYang: YinYang;
}

export interface BranchChar {
  ko: string;
  hanja: string;
  roman: string;
  /** Japanese reading of the branch, e.g. 子 → ね */
  ja: string;
  element: ElementKey;
  yinYang: YinYang;
  animalKo: string;
  animalEn: string;
  animalJa: string;
}

export interface Pillar {
  key: PillarKey;
  hangul: string;
  hanja: string;
  roman: string;
  stem: StemChar;
  branch: BranchChar;
  /** Ten God of the stem, relative to the Day Master. `null` only on the day pillar (the Day Master itself). */
  stemTenGod: TenGodKey | null;
  /** Ten God of the branch's main qi, relative to the Day Master. */
  branchTenGod: TenGodKey;
}

export interface ElementsSummary {
  counts: Record<ElementKey, number>;
  total: number;
  ratios: Record<ElementKey, number>;
  /** Element(s) with the highest count. */
  strongest: ElementKey[];
  /** Elements with a count of zero. */
  missing: ElementKey[];
}

export interface TenGodCount {
  key: TenGodKey;
  count: number;
}

export interface LuckCycle {
  pillarHangul: string;
  pillarHanja: string;
  pillarRoman: string;
  startAge: number;
  endAge: number;
}

export interface LuckSummary {
  direction: 'forward' | 'backward';
  /** Start age rounded to the nearest month, as counted by the 3-days-equals-1-year rule. */
  startAgeMonths: number;
  startAgeYears: number;
  startAgeMonthsRemainder: number;
  referenceTerm: {
    ko: string;
    hanja: string;
    side: 'prev' | 'next';
    year: number;
    month: number;
    day: number;
    hour: number;
    minute: number;
  };
  cycles: LuckCycle[];
  /** True when noon was assumed because the birth time is unknown. */
  noonAssumed: boolean;
}

export interface DateParts {
  year: number;
  month: number;
  day: number;
}

export interface ChartResult {
  schemaVersion: 'sajumemo.chart.v1';
  input: BirthInput;
  nickname: string;
  city: City;
  /** Solar calendar date actually used for calculation. */
  solarDate: DateParts;
  lunarDate: DateParts & { isLeapMonth: boolean };
  calendarUsed: CalendarType;
  hasHour: boolean;
  pillars: {
    year: Pillar;
    month: Pillar;
    day: Pillar;
    hour: Pillar | null;
  };
  dayMaster: StemChar;
  dayPillar: Pillar;
  elements: ElementsSummary;
  tenGods: TenGodCount[];
  luck: LuckSummary;
  /** Time correction details, for the "how this was calculated" disclosure. */
  calculation: {
    cityLon: number;
    tzOffsetMinutes: number;
    clockBasis: 'korea-legal' | 'fixed-offset';
    inputHour: number | null;
    inputMinute: number | null;
    correctedTime: { hour: number; minute: number } | null;
    isTimeCorrected: boolean;
    equationOfTimeSeconds: number | null;
    /** Term entry on the birth date, if any. */
    boundary: {
      termKo: string;
      termIndex: number;
      at: { hour: number; minute: number };
      nearBoundary: boolean;
    } | null;
  };
}

export class ChartError extends Error {
  code: 'invalid-date' | 'out-of-range' | 'invalid-input';
  constructor(code: ChartError['code'], message: string) {
    super(message);
    this.name = 'ChartError';
    this.code = code;
  }
}

export type ShareCardRatio = '1:1' | '9:16';

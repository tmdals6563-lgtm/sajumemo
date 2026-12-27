import { SIXTY_PILLARS, getPillarByHangul } from '@fullstackfamily/manseryeok';
import { describe, expect, it } from 'vitest';
import { DAY_MASTER_CONTENT } from '../../content/dayMasters';
import { DAY_PILLAR_CONTENT } from '../../content/dayPillars';
import { ELEMENT_CONTENT } from '../../content/elements';
import { TEN_GOD_CONTENT } from '../../content/tenGods';
import { LEGAL, LEGAL_KEYS } from '../../content/legal';
import { PRODUCTS, formatJPY, productPrice } from '../../content/products';
import { termName } from '../../content/terms';
import { SUPPORTED_LANGS, langFromTag } from '../../i18n/lang';
import { UI } from '../../i18n/ui';
import { CITIES, detectDefaultCity, getCity } from '../cities';
import { calculateChart, validateInput } from '../chart';
import { BRANCH_DATA, STEM_DATA, getTenGod, pillarByIndex, pillarId, pillarJaReading, pillarRoman } from '../core';
import { buildSanitizedChartPayload } from '../payload';
import { getUtcOffsetMinutes } from '../tz';
import { ChartError, type BirthInput, type TenGodKey } from '../types';

function input(overrides: Partial<BirthInput> = {}): BirthInput {
  return {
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
    ...overrides,
  };
}

/** Independent day-pillar check: civil-date JDN anchored at 2000-01-01 = 무오 (index 54). */
function jdn(y: number, m: number, d: number): number {
  const a = Math.floor((14 - m) / 12);
  const yy = y + 4800 - a;
  const mm = m + 12 * a - 3;
  return d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045;
}
function expectedDayIndex(y: number, m: number, d: number): number {
  const diff = jdn(y, m, d) - jdn(2000, 1, 1);
  return (((54 + diff) % 60) + 60) % 60;
}

describe('reference chart — 1998-01-23 10:30 Seoul', () => {
  const chart = calculateChart(input());

  it('computes the four pillars', () => {
    expect(chart.pillars.year.hangul).toBe('정축');
    expect(chart.pillars.month.hangul).toBe('계축');
    expect(chart.pillars.day.hangul).toBe('경오');
    expect(chart.pillars.hour?.hangul).toBe('신사');
    expect(chart.pillars.day.stemTenGod).toBeNull();
    expect(chart.pillars.day.roman).toBe('Gyeongo');
    expect(chart.dayMaster.hanja).toBe('庚');
    expect(chart.dayMaster.element).toBe('metal');
    expect(chart.dayMaster.yinYang).toBe('yang');
  });

  it('applies True Solar Time (longitude −32m, equation of time −702s) → 09:46', () => {
    expect(chart.calculation.correctedTime).toEqual({ hour: 9, minute: 46 });
    expect(chart.calculation.isTimeCorrected).toBe(true);
    expect(chart.calculation.equationOfTimeSeconds).toBeCloseTo(-702, 0);
    expect(chart.calculation.clockBasis).toBe('korea-legal');
  });

  it('converts the solar date to the lunar date', () => {
    expect(chart.solarDate).toEqual({ year: 1998, month: 1, day: 23 });
    expect(chart.lunarDate).toEqual({ year: 1997, month: 12, day: 25, isLeapMonth: false });
    expect(chart.calculation.boundary).toBeNull();
  });

  it('counts the five elements on 8 characters', () => {
    expect(chart.elements.total).toBe(8);
    expect(chart.elements.counts).toEqual({ wood: 0, fire: 3, earth: 2, metal: 2, water: 1 });
    expect(chart.elements.strongest).toEqual(['fire']);
    expect(chart.elements.missing).toEqual(['wood']);
    expect(chart.elements.ratios.fire).toBeCloseTo(3 / 8);
  });

  it('derives ten gods relative to the day master (경, yang metal)', () => {
    expect(chart.pillars.year.stemTenGod).toBe('jeonggwan');
    expect(chart.pillars.year.branchTenGod).toBe('jeongin');
    expect(chart.pillars.month.stemTenGod).toBe('sanggwan');
    expect(chart.pillars.month.branchTenGod).toBe('jeongin');
    expect(chart.pillars.day.branchTenGod).toBe('pyeongwan');
    expect(chart.pillars.hour?.stemTenGod).toBe('geopjae');
    expect(chart.pillars.hour?.branchTenGod).toBe('jeonggwan');
    expect(chart.tenGods).toEqual([
      { key: 'jeonggwan', count: 2 },
      { key: 'jeongin', count: 2 },
      { key: 'geopjae', count: 1 },
      { key: 'sanggwan', count: 1 },
      { key: 'pyeongwan', count: 1 },
    ]);
  });
});

describe('reference chart — 1995-03-15 08:00 Seoul', () => {
  const chart = calculateChart(input({ year: 1995, month: 3, day: 15, hour: 8, minute: 0 }));

  it('computes the four pillars and solar-time correction', () => {
    expect(chart.pillars.year.hangul).toBe('을해');
    expect(chart.pillars.month.hangul).toBe('기묘');
    expect(chart.pillars.day.hangul).toBe('을사');
    expect(chart.pillars.hour?.hangul).toBe('경진');
    expect(chart.calculation.correctedTime).toEqual({ hour: 7, minute: 19 });
    expect(chart.dayMaster.ko).toBe('을');
  });
});

describe('day pillar anchor (independent JDN check)', () => {
  const dates: Array<[number, number, number]> = [
    [1930, 5, 5],
    [1955, 8, 15],
    [1975, 11, 30],
    [1988, 6, 30],
    [2000, 1, 1],
    [2000, 2, 5],
    [2010, 8, 15],
    [2024, 2, 29],
    [2026, 12, 27],
  ];

  for (const [y, m, d] of dates) {
    it(`${y}-${m}-${d} matches the independent 60-cycle formula`, () => {
      const chart = calculateChart(input({ year: y, month: m, day: d, timeKnown: false }));
      expect(pillarId(chart.pillars.day.hangul)).toBe(expectedDayIndex(y, m, d));
    });
  }

  it('anchor: 2000-01-01 is 무오', () => {
    const chart = calculateChart(input({ year: 2000, month: 1, day: 1, timeKnown: false }));
    expect(chart.pillars.day.hangul).toBe('무오');
  });
});

describe('입춘 boundary — 2000-02-04 (입춘 21:40 KST)', () => {
  it('12:00 is still the previous year/month (기묘년 정축월)', () => {
    const chart = calculateChart(input({ year: 2000, month: 2, day: 4, hour: 12, minute: 0 }));
    expect(chart.pillars.year.hangul).toBe('기묘');
    expect(chart.pillars.month.hangul).toBe('정축');
    expect(chart.calculation.boundary).toMatchObject({
      termKo: '입춘',
      at: { hour: 21, minute: 40 },
      nearBoundary: false,
    });
  });

  it('20:40 is still before the entry', () => {
    const chart = calculateChart(input({ year: 2000, month: 2, day: 4, hour: 20, minute: 40 }));
    expect(chart.pillars.year.hangul).toBe('기묘');
    expect(chart.pillars.month.hangul).toBe('정축');
  });

  it('21:40 — the entry minute — flips to 경진년 무인월 and is flagged as borderline', () => {
    const chart = calculateChart(input({ year: 2000, month: 2, day: 4, hour: 21, minute: 40 }));
    expect(chart.pillars.year.hangul).toBe('경진');
    expect(chart.pillars.month.hangul).toBe('무인');
    expect(chart.calculation.boundary?.nearBoundary).toBe(true);
  });

  it('21:41 and 22:30 are after the entry', () => {
    expect(
      calculateChart(input({ year: 2000, month: 2, day: 4, hour: 21, minute: 41 })).pillars.year.hangul,
    ).toBe('경진');
    expect(
      calculateChart(input({ year: 2000, month: 2, day: 4, hour: 22, minute: 30 })).pillars.month.hangul,
    ).toBe('무인');
  });

  it('2000-02-05 00:10 is 경진년 무인월', () => {
    const chart = calculateChart(input({ year: 2000, month: 2, day: 5, hour: 0, minute: 10 }));
    expect(chart.pillars.year.hangul).toBe('경진');
    expect(chart.pillars.month.hangul).toBe('무인');
    expect(chart.pillars.day.hangul).toBe('계사');
  });

  it('without a birth time the noon rule applies and the boundary is reported', () => {
    const chart = calculateChart(input({ year: 2000, month: 2, day: 4, timeKnown: false }));
    expect(chart.hasHour).toBe(false);
    expect(chart.pillars.hour).toBeNull();
    expect(chart.pillars.year.hangul).toBe('기묘');
    expect(chart.pillars.month.hangul).toBe('정축');
    expect(chart.calculation.boundary).toMatchObject({ termKo: '입춘', at: { hour: 21, minute: 40 } });
  });
});

describe('unknown birth time — three pillars', () => {
  const chart = calculateChart(input({ timeKnown: false }));

  it('omits the hour pillar honestly', () => {
    expect(chart.hasHour).toBe(false);
    expect(chart.pillars.hour).toBeNull();
    expect(chart.pillars.year.hangul).toBe('정축');
    expect(chart.pillars.month.hangul).toBe('계축');
    expect(chart.pillars.day.hangul).toBe('경오');
  });

  it('counts 6 characters and 5 ten-god positions', () => {
    expect(chart.elements.total).toBe(6);
    expect(chart.tenGods.reduce((s, t) => s + t.count, 0)).toBe(5);
    expect(chart.luck.noonAssumed).toBe(true);
    expect(chart.calculation.correctedTime).toBeNull();
  });
});

describe('overseas births — time zone, DST and longitude', () => {
  it('New York 2000-01-01 12:00 (EST, UTC−5)', () => {
    const chart = calculateChart(input({ cityId: 'newyork', year: 2000, month: 1, day: 1, hour: 12, minute: 0 }));
    expect(chart.calculation.tzOffsetMinutes).toBe(-300);
    expect(chart.calculation.clockBasis).toBe('fixed-offset');
    expect(chart.pillars.year.hangul).toBe('기묘');
    expect(chart.pillars.month.hangul).toBe('병자');
    expect(chart.pillars.day.hangul).toBe('무오');
    expect(chart.pillars.hour?.hangul).toBe('무오');
    expect(chart.calculation.correctedTime).toEqual({ hour: 12, minute: 1 });
  });

  it('New York 1990-07-04 09:30 is EDT (UTC−4) and corrects to 08:30 → 진시 (경진)', () => {
    const chart = calculateChart(input({ cityId: 'newyork', year: 1990, month: 7, day: 4, hour: 9, minute: 30 }));
    expect(chart.calculation.tzOffsetMinutes).toBe(-240);
    expect(chart.calculation.correctedTime).toEqual({ hour: 8, minute: 30 });
    expect(chart.pillars.hour?.hangul).toBe('경진');
  });

  it('Seoul 1988-07-01 00:10 — Korean DST moves the day pillar to the previous day (병진)', () => {
    const chart = calculateChart(input({ year: 1988, month: 7, day: 1, hour: 0, minute: 10 }));
    expect(chart.pillars.year.hangul).toBe('무진');
    expect(chart.pillars.month.hangul).toBe('무오');
    expect(chart.pillars.day.hangul).toBe('병진');
    expect(chart.pillars.hour?.hangul).toBe('기해');
    // Compared with the naive KST-fixed reading, the day pillar would wrongly be 정사.
    expect(chart.pillars.day.hangul).not.toBe('정사');
  });

  it('UTC offsets follow IANA data including half-hour zones and southern-hemisphere DST', () => {
    expect(getUtcOffsetMinutes('Asia/Seoul', 1998, 1, 23, 10, 30)).toBe(540);
    expect(getUtcOffsetMinutes('Asia/Seoul', 1988, 7, 1, 0, 10)).toBe(600);
    expect(getUtcOffsetMinutes('Asia/Seoul', 1960, 6, 1, 12, 0)).toBe(570);
    expect(getUtcOffsetMinutes('America/New_York', 1990, 7, 4, 9, 30)).toBe(-240);
    expect(getUtcOffsetMinutes('America/New_York', 1990, 1, 4, 9, 30)).toBe(-300);
    expect(getUtcOffsetMinutes('Europe/London', 2020, 7, 1, 10, 0)).toBe(60);
    expect(getUtcOffsetMinutes('Asia/Kolkata', 2020, 7, 15, 10, 0)).toBe(330);
    expect(getUtcOffsetMinutes('Australia/Sydney', 2020, 1, 15, 10, 0)).toBe(660);
  });

  it('Sydney 2020-01-15 10:00 gets +11h (AEDT) and a True Solar Time correction', () => {
    const chart = calculateChart(input({ cityId: 'sydney', year: 2020, month: 1, day: 15, hour: 10, minute: 0 }));
    expect(chart.calculation.tzOffsetMinutes).toBe(660);
    expect(chart.calculation.correctedTime).toEqual({ hour: 8, minute: 56 });
  });
});

describe('lunar calendar input', () => {
  it('lunar 2024-01-01 10:00 equals solar 2024-02-10 10:00', () => {
    const lunar = calculateChart(input({ calendar: 'lunar', year: 2024, month: 1, day: 1, hour: 10, minute: 0 }));
    const solar = calculateChart(input({ calendar: 'solar', year: 2024, month: 2, day: 10, hour: 10, minute: 0 }));
    expect(lunar.solarDate).toEqual({ year: 2024, month: 2, day: 10 });
    expect(lunar.calendarUsed).toBe('lunar');
    expect(lunar.pillars.year.hangul).toBe(solar.pillars.year.hangul);
    expect(lunar.pillars.month.hangul).toBe(solar.pillars.month.hangul);
    expect(lunar.pillars.day.hangul).toBe(solar.pillars.day.hangul);
    expect(lunar.pillars.hour?.hangul).toBe(solar.pillars.hour?.hangul);
  });

  it('lunar leap month 2023-02-01 (윤2월) → solar 2023-03-22', () => {
    const chart = calculateChart(
      input({ calendar: 'lunar', isLeapMonth: true, year: 2023, month: 2, day: 1, hour: 10, minute: 0 }),
    );
    expect(chart.solarDate).toEqual({ year: 2023, month: 3, day: 22 });
    expect(chart.lunarDate).toEqual({ year: 2023, month: 2, day: 1, isLeapMonth: true });
  });

  it('a lunar leap month that does not exist throws ChartError(invalid-date)', () => {
    expect(() =>
      calculateChart(input({ calendar: 'lunar', isLeapMonth: true, year: 2024, month: 4, day: 1 })),
    ).toThrowError(ChartError);
    try {
      calculateChart(input({ calendar: 'lunar', isLeapMonth: true, year: 2024, month: 4, day: 1 }));
    } catch (err) {
      expect((err as ChartError).code).toBe('invalid-date');
    }
  });
});

describe('input validation', () => {
  it('rejects an impossible solar date', () => {
    expect(() => calculateChart(input({ year: 2023, month: 2, day: 30 }))).toThrowError(ChartError);
  });

  it('rejects years outside 1900–2026', () => {
    expect(() => validateInput(input({ year: 1899 }))).toThrowError(ChartError);
    expect(() => validateInput(input({ year: 2027 }))).toThrowError(ChartError);
    expect(() => validateInput(input({ year: 2026 }))).not.toThrow();
  });

  it('rejects a missing gender or bad hour', () => {
    expect(() => validateInput(input({ gender: '' as unknown as BirthInput['gender'] }))).toThrowError(ChartError);
    expect(() => validateInput(input({ hour: 24 }))).toThrowError(ChartError);
    expect(() => validateInput(input({ timeKnown: false, hour: 99 }))).not.toThrow();
  });
});

describe('ten gods table', () => {
  it('갑 (yang wood) day master maps the ten stems to the standard sequence', () => {
    const expected: TenGodKey[] = [
      'bigyeon',
      'geopjae',
      'siksin',
      'sanggwan',
      'pyeonjae',
      'jeongjae',
      'pyeongwan',
      'jeonggwan',
      'pyeonin',
      'jeongin',
    ];
    const actual = STEM_DATA.map((stem) => getTenGod('wood', 'yang', stem.element, stem.yinYang));
    expect(actual).toEqual(expected);
  });

  it('never throws for any day master × any character', () => {
    for (const dm of STEM_DATA) {
      for (const target of [...STEM_DATA, ...BRANCH_DATA]) {
        expect(typeof getTenGod(dm.element, dm.yinYang, target.element, target.yinYang)).toBe('string');
      }
    }
  });
});

describe('luck cycle (대운)', () => {
  it('female born in a yin year (1998-01-23) → forward, 4 years 0 months, cycles from 입춘', () => {
    const chart = calculateChart(input({ gender: 'female' }));
    expect(chart.luck.direction).toBe('forward');
    expect(chart.luck.startAgeMonths).toBe(48);
    expect(chart.luck.startAgeYears).toBe(4);
    expect(chart.luck.startAgeMonthsRemainder).toBe(0);
    expect(chart.luck.referenceTerm).toMatchObject({
      ko: '입춘',
      side: 'next',
      year: 1998,
      month: 2,
      day: 4,
      hour: 9,
      minute: 57,
    });
    expect(chart.luck.cycles.map((c) => c.pillarHangul)).toEqual(['갑인', '을묘', '병진']);
    expect(chart.luck.cycles[0].startAge).toBe(4);
    expect(chart.luck.cycles[0].endAge).toBe(14);
  });

  it('male born in a yin year (1998-01-23) → backward, 5 years 10 months, cycles from 소한', () => {
    const chart = calculateChart(input({ gender: 'male' }));
    expect(chart.luck.direction).toBe('backward');
    expect(chart.luck.startAgeMonths).toBe(70);
    expect(chart.luck.startAgeYears).toBe(5);
    expect(chart.luck.startAgeMonthsRemainder).toBe(10);
    expect(chart.luck.referenceTerm).toMatchObject({
      ko: '소한',
      side: 'prev',
      year: 1998,
      month: 1,
      day: 5,
      hour: 22,
      minute: 18,
    });
    expect(chart.luck.cycles.map((c) => c.pillarHangul)).toEqual(['임자', '신해', '경술']);
  });

  it('2000-02-05 00:10 female (yang year) → backward, born 2.5h after 입춘 → 0 months', () => {
    const chart = calculateChart(input({ year: 2000, month: 2, day: 5, hour: 0, minute: 10, gender: 'female' }));
    expect(chart.luck.direction).toBe('backward');
    expect(chart.luck.startAgeMonths).toBe(0);
    expect(chart.luck.referenceTerm).toMatchObject({ ko: '입춘', year: 2000, month: 2, day: 4, hour: 21, minute: 40 });
  });
});

describe('buildSanitizedChartPayload — privacy contract', () => {
  it('never includes nickname, raw birth date, time, city or longitude', () => {
    const chart = calculateChart(input({ nickname: '승민', cityId: 'seoul' }));
    const payload = buildSanitizedChartPayload(chart);
    const json = JSON.stringify(payload);
    for (const forbidden of ['승민', '1998', '1998-01-23', '10:30', '서울', 'Seoul', '126.978', 'sajumemo.app']) {
      expect(json).not.toContain(forbidden);
    }
    expect(Object.keys(payload)).toEqual([
      'schemaVersion',
      'hasHour',
      'calendarUsed',
      'dayMaster',
      'pillars',
      'elements',
      'tenGods',
      'luck',
      'boundaryUncertain',
    ]);
    expect(payload.schemaVersion).toBe('sajumemo.chart.v1');
    expect(payload.dayMaster.hanja).toBe('庚');
    expect(payload.pillars).toHaveLength(4);
    expect(payload.elements.total).toBe(8);
    expect(payload.boundaryUncertain).toBe(false);
  });

  it('drops the hour pillar when the time is unknown and flags a borderline term day', () => {
    const unknown = buildSanitizedChartPayload(calculateChart(input({ timeKnown: false })));
    expect(unknown.hasHour).toBe(false);
    expect(unknown.pillars).toHaveLength(3);
    expect(unknown.elements.total).toBe(6);

    const near = buildSanitizedChartPayload(
      calculateChart(input({ year: 2000, month: 2, day: 4, hour: 21, minute: 40 })),
    );
    expect(near.boundaryUncertain).toBe(true);
  });
});

describe('data integrity', () => {
  it('stems, branches and pillars line up with the manseryeok tables', () => {
    expect(STEM_DATA).toHaveLength(10);
    expect(BRANCH_DATA).toHaveLength(12);
    expect(new Set(STEM_DATA.map((s) => s.hanja)).size).toBe(10);
    expect(new Set(BRANCH_DATA.map((b) => b.ko)).size).toBe(12);
    for (const p of SIXTY_PILLARS) {
      const found = getPillarByHangul(p.combined.hangul);
      expect(found?.id).toBe(p.id);
    }
    expect(pillarRoman('경오')).toBe('Gyeongo');
    expect(pillarByIndex(0).hangul).toBe('갑자');
    expect(pillarByIndex(59).hangul).toBe('계해');
    expect(pillarByIndex(60).hangul).toBe('갑자');
    expect(pillarByIndex(-1).hangul).toBe('계해');
  });

  it('cities use valid IANA zones and unique ids', () => {
    expect(new Set(CITIES.map((c) => c.id)).size).toBe(CITIES.length);
    for (const city of CITIES) {
      expect(() => new Intl.DateTimeFormat('en-US', { timeZone: city.tz })).not.toThrow();
      expect(Math.abs(city.lon)).toBeLessThanOrEqual(180);
      expect(Math.abs(city.lat)).toBeLessThanOrEqual(90);
    }
    expect(getCity('seoul')?.isKorea).toBe(true);
    expect(getCity('nowhere')).toBeUndefined();
    expect(detectDefaultCity('Asia/Seoul')).toBe('seoul');
    expect(detectDefaultCity('America/New_York')).toBe('newyork');
    expect(detectDefaultCity('Mars/Olympus')).toBe('seoul');
  });

  it('has copy for every day master, day pillar, ten god and product', () => {
    for (const stem of STEM_DATA) {
      expect(DAY_MASTER_CONTENT[stem.ko]).toBeDefined();
      expect(DAY_MASTER_CONTENT[stem.ko].ko.body).toHaveLength(2);
      expect(DAY_MASTER_CONTENT[stem.ko].en.strengths).toHaveLength(3);
    }
    for (const p of SIXTY_PILLARS) {
      expect(DAY_PILLAR_CONTENT[p.combined.hangul]).toBeDefined();
      expect(DAY_PILLAR_CONTENT[p.combined.hangul].ko.name.length).toBeGreaterThan(0);
      expect(DAY_PILLAR_CONTENT[p.combined.hangul].en.line.length).toBeGreaterThan(0);
    }
    expect(Object.keys(DAY_PILLAR_CONTENT)).toHaveLength(60);
    expect(Object.keys(TEN_GOD_CONTENT)).toHaveLength(10);
    expect(PRODUCTS.map((p) => p.id)).toEqual(['newyear2027', 'full', 'couple', 'bundle']);
    expect(PRODUCTS.map((p) => [p.priceUSD, p.priceKRW])).toEqual([
      [4.99, 5900],
      [9.99, 9900],
      [7.99, 7900],
      [12.99, 12900],
    ]);
  });
});

describe('Japanese (ja) locale — complete third language', () => {
  it('maps browser language tags: ko* → ko, ja* → ja, others → en', () => {
    expect(langFromTag('ko-KR')).toBe('ko');
    expect(langFromTag('ko')).toBe('ko');
    expect(langFromTag('ja-JP')).toBe('ja');
    expect(langFromTag('JA')).toBe('ja');
    expect(langFromTag('en-US')).toBe('en');
    expect(langFromTag('fr-FR')).toBe('en');
    expect(langFromTag(undefined)).toBe('en');
  });

  it('has matching UI keys and non-empty copy in all three languages', () => {
    const koKeys = Object.keys(UI.ko).sort();
    expect(Object.keys(UI.en).sort()).toEqual(koKeys);
    expect(Object.keys(UI.ja).sort()).toEqual(koKeys);
    for (const lang of SUPPORTED_LANGS) {
      for (const [key, value] of Object.entries(UI[lang])) {
        if (typeof value === 'string') {
          expect(value.trim().length, `${lang}.${key}`).toBeGreaterThan(0);
        } else if (Array.isArray(value)) {
          expect(value.length, `${lang}.${key}`).toBeGreaterThan(0);
        }
      }
    }
    // Japanese terms follow the standard 四柱推命 vocabulary.
    expect(UI.ja.sectionPillars).toContain('命式');
    expect(UI.ja.sectionDayMaster).toContain('日干');
    expect(UI.ja.sectionTenGods).toContain('通変星');
    expect(UI.ja.sectionLuck).toContain('大運');
    expect(UI.ja.heroEyebrow).toContain('四柱推命');
    expect(UI.ja.timeUnknown).toContain('出生時刻が不明');
    expect(UI.ja.timeUnknown).toContain('三柱');
  });

  it('ships all four legal documents in Japanese with the same section count', () => {
    for (const key of LEGAL_KEYS) {
      expect(LEGAL[key].ja.sections.length).toBe(LEGAL[key].ko.sections.length);
      expect(LEGAL[key].ja.sections.length).toBe(LEGAL[key].en.sections.length);
      expect(LEGAL[key].ja.title.length).toBeGreaterThan(0);
      expect(LEGAL[key].ja.updated).toBe('2026-12-27');
      expect(JSON.stringify(LEGAL[key].ja)).not.toContain('undefined');
    }
    expect(LEGAL.terms.ja.title).toBe('利用規約');
    expect(LEGAL.privacy.ja.title).toBe('プライバシーポリシー');
    expect(LEGAL.refund.ja.title).toBe('返金ポリシー');
    expect(LEGAL.disclaimer.ja.title).toBe('エンタメ免責事項');
  });

  it('prices Japanese products in JPY alongside the KRW/USD prices', () => {
    expect(PRODUCTS.map((p) => p.priceJPY)).toEqual([680, 1480, 1180, 1980]);
    expect(formatJPY(1480)).toBe('¥1,480');
    expect(productPrice(PRODUCTS[1], 'ja')).toEqual({ primary: '¥1,480', secondary: '$9.99' });
    expect(productPrice(PRODUCTS[1], 'ko').primary).toBe('9,900원');
    expect(productPrice(PRODUCTS[1], 'en').primary).toBe('$9.99');
    expect(productPrice(PRODUCTS[0], 'ja').primary).toBe('¥680');
    expect(productPrice(PRODUCTS[2], 'ja').primary).toBe('¥1,180');
    expect(productPrice(PRODUCTS[3], 'ja').primary).toBe('¥1,980');
    for (const p of PRODUCTS) {
      expect(p.ja.name.length).toBeGreaterThan(0);
      expect(p.ja.features.length).toBe(p.ko.features.length);
      expect(p.ja.tagline.length).toBeGreaterThan(0);
    }
  });

  it('has Japanese copy for every day master, day pillar, element, ten god and city', () => {
    for (const stem of STEM_DATA) {
      const copy = DAY_MASTER_CONTENT[stem.ko].ja;
      expect(copy.body).toHaveLength(2);
      expect(copy.keywords).toHaveLength(3);
      expect(copy.strengths).toHaveLength(3);
      expect(copy.watch).toHaveLength(2);
      expect(copy.title.length).toBeGreaterThan(0);
      expect(stem.ja.length).toBeGreaterThan(0);
    }
    for (const p of SIXTY_PILLARS) {
      const copy = DAY_PILLAR_CONTENT[p.combined.hangul];
      expect(copy.ja.name.length).toBeGreaterThan(0);
      expect(copy.ja.line.length).toBeGreaterThan(0);
    }
    for (const b of BRANCH_DATA) {
      expect(b.ja.length).toBeGreaterThan(0);
      expect(b.animalJa.length).toBeGreaterThan(0);
    }
    for (const key of Object.keys(ELEMENT_CONTENT) as Array<keyof typeof ELEMENT_CONTENT>) {
      expect(ELEMENT_CONTENT[key].ja.name.length).toBeGreaterThan(0);
      expect(ELEMENT_CONTENT[key].ja.strong.length).toBeGreaterThan(0);
      expect(ELEMENT_CONTENT[key].ja.absent.length).toBeGreaterThan(0);
    }
    for (const key of Object.keys(TEN_GOD_CONTENT) as TenGodKey[]) {
      expect(TEN_GOD_CONTENT[key].ja.name.length).toBeGreaterThan(0);
      expect(TEN_GOD_CONTENT[key].ja.line.length).toBeGreaterThan(0);
    }
    for (const city of CITIES) {
      expect(city.ja.length).toBeGreaterThan(0);
      expect(city.countryJa.length).toBeGreaterThan(0);
    }
    expect(pillarJaReading('경오')).toBe('かのえうま');
    expect(termName('입춘', 'ja')).toBe('立春');
    expect(termName('입춘', 'en')).toContain('Ipchun');
    expect(termName('입춘', 'ko')).toBe('입춘');
  });
});

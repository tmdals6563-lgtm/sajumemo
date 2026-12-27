import { describe, expect, it } from 'vitest';
import { parseRoute } from '../../router';
import { SUPPORTED_LANGS } from '../../i18n/lang';
import { OBANGGI, OBANGGI_ORDER, rollObanggi, shuffleFlags } from '../obanggi';
import { ORACLE_UI } from '../oracleCopy';
import {
  RICE_CONTENT,
  RICE_MAX,
  RICE_MIN,
  RICE_PILE_RADIUS,
  RICE_RANGES,
  RICE_RING_MAX,
  RICE_RING_MIN,
  readRice,
  riceGrainDistance,
  riceParity,
  riceRange,
  rollRiceCount,
  scatterRice,
} from '../rice';
import {
  YUT_CODES,
  YUT_GUA,
  YUT_GRADES,
  YUT_RESULTS,
  YUT_RESULT_VALUE,
  getYutGua,
  gradeLabel,
  rollYutSticks,
  yutCodeOf,
  yutCodeDigits,
  yutGuaIsComplete,
  yutResultFromFlatCount,
  yutResultLabel,
  yutThrowFromSticks,
} from '../yutData';

// Any Hangul syllable — Japanese copy must never carry Korean readings.
const HANGUL = /[\uAC00-\uD7A3]/;

function sentences(text: string): number {
  return text
    .split(/(?<=[.!?。！？])\s*/u)
    .map((s) => s.trim())
    .filter((s) => s.length > 0).length;
}

describe('① 오방기 뽑기 — five obang colours in three languages', () => {
  it('has exactly the five traditional colours (blue, red, yellow, white, black)', () => {
    expect(OBANGGI_ORDER).toEqual(['blue', 'red', 'yellow', 'white', 'black']);
    expect(Object.keys(OBANGGI).sort()).toEqual([...OBANGGI_ORDER].sort());
    expect(OBANGGI.blue.hanja).toBe('靑');
    expect(OBANGGI.red.hanja).toBe('赤');
    expect(OBANGGI.yellow.hanja).toBe('黃');
    expect(OBANGGI.white.hanja).toBe('白');
    expect(OBANGGI.black.hanja).toBe('黑');
  });

  it('fills every field in ko / en / ja with no gaps', () => {
    for (const id of OBANGGI_ORDER) {
      for (const lang of SUPPORTED_LANGS) {
        const copy = OBANGGI[id].copy[lang];
        for (const [field, value] of Object.entries(copy)) {
          expect(value.trim().length, `${id}.${lang}.${field}`).toBeGreaterThan(0);
        }
        expect(sentences(copy.body), `${id}.${lang}.body sentences`).toBeGreaterThanOrEqual(2);
      }
    }
  });

  it('has zero Hangul syllables in Japanese copy', () => {
    for (const id of OBANGGI_ORDER) {
      for (const [field, value] of Object.entries(OBANGGI[id].copy.ja)) {
        expect(HANGUL.test(value), `obanggi.${id}.ja.${field}: ${value}`).toBe(false);
      }
    }
    expect(OBANGGI.blue.copy.ja.name).toBe('青旗');
    expect(OBANGGI.white.copy.ja.keyword).toContain('浄化');
  });

  it('names the traditional meanings (백기 정화·새 출발, 홍기 성사·열정, 청기 조심·준비, 황기 중심·안정, 흑기 멈춤 후 재정비)', () => {
    expect(OBANGGI.white.copy.ko.keyword).toContain('정화');
    expect(OBANGGI.white.copy.ko.keyword).toContain('새 출발');
    expect(OBANGGI.red.copy.ko.keyword).toContain('성사');
    expect(OBANGGI.red.copy.ko.keyword).toContain('열정');
    expect(OBANGGI.blue.copy.ko.keyword).toContain('준비');
    expect(OBANGGI.blue.copy.ko.caution.length).toBeGreaterThan(0);
    expect(OBANGGI.yellow.copy.ko.keyword).toContain('중심');
    expect(OBANGGI.yellow.copy.ko.keyword).toContain('안정');
    expect(OBANGGI.black.copy.ko.keyword).toContain('멈춤');
    expect(OBANGGI.black.copy.ko.keyword).toContain('재정비');
  });

  it('rollObanggi always returns one of the five colours, covering all five across the unit range', () => {
    expect(rollObanggi(() => 0)).toBe('blue');
    expect(rollObanggi(() => 0.9999)).toBe('black');
    const seen = new Set<string>();
    for (let i = 0; i < 5; i += 1) seen.add(rollObanggi(() => (i + 0.5) / 5));
    expect([...seen].sort()).toEqual([...OBANGGI_ORDER].sort());
    // shuffleFlags keeps the same members
    const shuffled = shuffleFlags(OBANGGI_ORDER, () => 0.42);
    expect([...shuffled].sort()).toEqual([...OBANGGI_ORDER].sort());
  });
});

describe('② 쌀점 · 척미점 — grain count, render count and odd/even rule', () => {
  it('rollRiceCount stays inside 1..24', () => {
    expect(rollRiceCount(() => 0)).toBe(RICE_MIN);
    expect(rollRiceCount(() => 0.999999)).toBe(RICE_MAX);
    for (let i = 0; i < 200; i += 1) {
      const n = rollRiceCount(() => (i + 0.5) / 200);
      expect(n).toBeGreaterThanOrEqual(RICE_MIN);
      expect(n).toBeLessThanOrEqual(RICE_MAX);
      expect(Number.isInteger(n)).toBe(true);
    }
  });

  it('renders exactly the judged number of scattered grains for every count 1..24', () => {
    for (let n = RICE_MIN; n <= RICE_MAX; n += 1) {
      for (const seed of [1, 7, n, n * 31]) {
        const grains = scatterRice(n, seed);
        // The grains actually drawn outside the pile === the number shown to the user.
        expect(grains.length, `count ${n} seed ${seed}`).toBe(n);
        expect(readRice(n, 'ko').count).toBe(n);
        for (const g of grains) {
          const d = riceGrainDistance(g);
          expect(d, `grain distance ${d}`).toBeGreaterThan(RICE_PILE_RADIUS);
          expect(d).toBeLessThanOrEqual(RICE_RING_MAX + 0.8);
          expect(d).toBeGreaterThanOrEqual(RICE_RING_MIN - 0.8);
          expect(g.x).toBeGreaterThan(0);
          expect(g.x).toBeLessThan(100);
          expect(g.y).toBeGreaterThan(0);
          expect(g.y).toBeLessThan(100);
        }
      }
    }
  });

  it('scatterRice is deterministic for a count + seed and has no duplicate positions', () => {
    const a = scatterRice(17, 5);
    const b = scatterRice(17, 5);
    expect(a).toEqual(b);
    const keys = new Set(a.map((g) => `${g.x.toFixed(2)},${g.y.toFixed(2)}`));
    expect(keys.size).toBe(17);
    expect(scatterRice(0, 5)).toEqual([]);
  });

  it('odd counts are yang (go ahead) and even counts are yin (pause and look)', () => {
    for (let n = RICE_MIN; n <= RICE_MAX; n += 1) {
      const expected = n % 2 === 1 ? 'yang' : 'yin';
      expect(riceParity(n), `count ${n}`).toBe(expected);
      const reading = readRice(n, 'ko');
      expect(reading.parity).toBe(expected);
      expect(reading.copy).toEqual(RICE_CONTENT[riceRange(n).id][expected === 'yang' ? 'odd' : 'even'].ko);
    }
  });

  it('maps counts to the four ranges without gaps or overlaps', () => {
    expect(RICE_RANGES.map((r) => [r.id, r.min, r.max])).toEqual([
      ['seed', 1, 6],
      ['sprout', 7, 12],
      ['stem', 13, 18],
      ['fruit', 19, 24],
    ]);
    for (let n = RICE_MIN; n <= RICE_MAX; n += 1) {
      const r = riceRange(n);
      expect(n).toBeGreaterThanOrEqual(r.min);
      expect(n).toBeLessThanOrEqual(r.max);
    }
  });

  it('has complete ko / en / ja readings for every range and parity, with no Hangul in ja', () => {
    for (const range of RICE_RANGES) {
      for (const parity of ['odd', 'even'] as const) {
        for (const lang of SUPPORTED_LANGS) {
          const copy = RICE_CONTENT[range.id][parity][lang];
          expect(copy.title.trim().length, `${range.id}.${parity}.${lang}.title`).toBeGreaterThan(0);
          expect(copy.meaning.trim().length, `${range.id}.${parity}.${lang}.meaning`).toBeGreaterThan(0);
          expect(copy.action.trim().length, `${range.id}.${parity}.${lang}.action`).toBeGreaterThan(0);
          expect(sentences(copy.meaning), `${range.id}.${parity}.${lang}.meaning sentences`).toBeGreaterThanOrEqual(2);
          if (lang === 'ja') {
            expect(HANGUL.test(copy.title + copy.meaning + copy.action), `${range.id}.${parity}.ja`).toBe(false);
          }
          expect(range.label[lang].trim().length).toBeGreaterThan(0);
          expect(range.span[lang].trim().length).toBeGreaterThan(0);
        }
      }
    }
    // All 8 outcomes read differently
    const titles = new Set<string>();
    for (const range of RICE_RANGES) for (const p of ['odd', 'even'] as const) titles.add(RICE_CONTENT[range.id][p].ko.title);
    expect(titles.size).toBe(8);
  });
});

describe('③ 윷점 — 64 signs (111~444)', () => {
  it('has all 64 codes from 111 to 444 with no duplicates and no gaps', () => {
    const expected: string[] = [];
    for (const a of [1, 2, 3, 4]) for (const b of [1, 2, 3, 4]) for (const c of [1, 2, 3, 4]) expected.push(`${a}${b}${c}`);
    expect(expected.length).toBe(64);
    expect(YUT_CODES).toEqual(expected);
    expect(new Set(YUT_CODES).size).toBe(64);
    expect(Object.keys(YUT_GUA).sort()).toEqual([...expected].sort());
    for (const code of expected) {
      expect(getYutGua(code)?.code, `gua ${code}`).toBe(code);
    }
    expect(getYutGua('555')).toBeUndefined();
    expect(getYutGua('000')).toBeUndefined();
  });

  it('has unique traditional names and hanja across all 64 signs', () => {
    const codes = Object.keys(YUT_GUA);
    expect(new Set(codes.map((c) => YUT_GUA[c].name.ko)).size).toBe(64);
    expect(new Set(codes.map((c) => YUT_GUA[c].name.en)).size).toBe(64);
    expect(new Set(codes.map((c) => YUT_GUA[c].name.ja)).size).toBe(64);
    expect(new Set(codes.map((c) => YUT_GUA[c].hanja)).size).toBe(64);
    for (const c of codes) expect(YUT_GUA[c].hanja.length).toBe(4);
    expect(YUT_GUA['111'].name.ko).toBe('어린아이가 인자한 어머니를 만난다');
    expect(YUT_GUA['111'].hanja).toBe('兒見慈母');
    expect(YUT_GUA['141'].name.ko).toBe('나무에 뿌리가 없다');
    expect(YUT_GUA['444'].name.ko).toBe('형이 아우를 얻는다');
  });

  it('fills every required field in ko / en / ja for all 64 signs (oneLine, 2–3 sentence body, advice)', () => {
    for (const code of YUT_CODES) {
      const gua = YUT_GUA[code];
      expect(yutGuaIsComplete(gua), `complete ${code}`).toBe(true);
      expect(Object.keys(YUT_GRADES)).toContain(gua.grade);
      for (const lang of SUPPORTED_LANGS) {
        expect(gua.name[lang].trim().length, `${code}.${lang}.name`).toBeGreaterThan(0);
        const c = gua.copy[lang];
        expect(c.oneLine.trim().length, `${code}.${lang}.oneLine`).toBeGreaterThan(0);
        expect(c.body.trim().length, `${code}.${lang}.body`).toBeGreaterThan(20);
        expect(c.advice.trim().length, `${code}.${lang}.advice`).toBeGreaterThan(0);
        const n = sentences(c.body);
        expect(n, `${code}.${lang}.body sentence count = ${n}`).toBeGreaterThanOrEqual(2);
        expect(n, `${code}.${lang}.body sentence count = ${n}`).toBeLessThanOrEqual(4);
      }
    }
  });

  it('has zero Hangul syllables in the Japanese name and copy of all 64 signs', () => {
    for (const code of YUT_CODES) {
      const gua = YUT_GUA[code];
      expect(HANGUL.test(gua.name.ja), `${code}.ja.name: ${gua.name.ja}`).toBe(false);
      for (const [field, value] of Object.entries(gua.copy.ja)) {
        expect(HANGUL.test(value), `${code}.ja.${field}`).toBe(false);
      }
    }
  });

  it('maps yut results to values: 도=1, 개=2, 걸=3, 윷=4, 모=4', () => {
    expect(YUT_RESULT_VALUE).toEqual({ do: 1, gae: 2, geol: 3, yut: 4, mo: 4 });
    const byKey = Object.fromEntries(YUT_RESULTS.map((r) => [r.key, r]));
    expect(byKey.do.value).toBe(1);
    expect(byKey.gae.value).toBe(2);
    expect(byKey.geol.value).toBe(3);
    expect(byKey.yut.value).toBe(4);
    expect(byKey.mo.value).toBe(4);
    // flat-up stick count → traditional result
    expect(yutResultFromFlatCount(0).key).toBe('mo');
    expect(yutResultFromFlatCount(0).value).toBe(4);
    expect(yutResultFromFlatCount(1).key).toBe('do');
    expect(yutResultFromFlatCount(1).value).toBe(1);
    expect(yutResultFromFlatCount(2).key).toBe('gae');
    expect(yutResultFromFlatCount(2).value).toBe(2);
    expect(yutResultFromFlatCount(3).key).toBe('geol');
    expect(yutResultFromFlatCount(3).value).toBe(3);
    expect(yutResultFromFlatCount(4).key).toBe('yut');
    expect(yutResultFromFlatCount(4).value).toBe(4);
  });

  it('reads the four sticks the traditional way (flat side up counts, all round = 모 = 4)', () => {
    expect(yutThrowFromSticks([true, false, false, false]).result).toBe('do');
    expect(yutThrowFromSticks([true, false, false, false]).value).toBe(1);
    expect(yutThrowFromSticks([true, true, false, false]).result).toBe('gae');
    expect(yutThrowFromSticks([true, true, true, false]).result).toBe('geol');
    expect(yutThrowFromSticks([true, true, true, true]).result).toBe('yut');
    expect(yutThrowFromSticks([true, true, true, true]).value).toBe(4);
    expect(yutThrowFromSticks([false, false, false, false]).result).toBe('mo');
    expect(yutThrowFromSticks([false, false, false, false]).value).toBe(4);
    // always four sticks
    expect(rollYutSticks(() => 0.99)).toEqual([false, false, false, false]);
    expect(rollYutSticks(() => 0.01)).toEqual([true, true, true, true]);
    expect(rollYutSticks().length).toBe(4);
  });

  it('builds a valid 64-sign code from every combination of three throws', () => {
    expect(yutCodeOf([1, 1, 1])).toBe('111');
    expect(yutCodeOf([4, 4, 4])).toBe('444');
    expect(yutCodeOf([3, 1, 4])).toBe('314');
    expect(yutCodeDigits('314')).toEqual([3, 1, 4]);
    for (const a of [1, 2, 3, 4]) {
      for (const b of [1, 2, 3, 4]) {
        for (const c of [1, 2, 3, 4]) {
          const code = yutCodeOf([a, b, c]);
          expect(YUT_GUA[code], `missing ${code}`).toBeDefined();
        }
      }
    }
    // Every code maps back to its three digits
    for (const code of YUT_CODES) {
      expect(yutCodeOf(yutCodeDigits(code))).toBe(code);
    }
  });

  it('labels results and grades in all three languages', () => {
    for (const r of YUT_RESULTS) {
      expect(r.ko.length).toBeGreaterThan(0);
      expect(r.en.length).toBeGreaterThan(0);
      expect(r.ja.length).toBeGreaterThan(0);
      expect(HANGUL.test(r.ja)).toBe(false);
      for (const lang of SUPPORTED_LANGS) expect(yutResultLabel(r.key, lang)).toBe(r[lang]);
    }
    for (const g of Object.values(YUT_GRADES)) {
      expect(g.ko.length).toBeGreaterThan(0);
      expect(g.en.length).toBeGreaterThan(0);
      expect(g.ja.length).toBeGreaterThan(0);
      expect(HANGUL.test(g.ja)).toBe(false);
    }
    expect(gradeLabel('daegil', 'ko')).toBe('대길');
    expect(gradeLabel('hyung', 'ja')).toBe('凶');
    // Every grade is used at least once
    expect(new Set(Object.values(YUT_GUA).map((g) => g.grade)).size).toBe(5);
  });
});

describe('oracle UI copy — ko / en / ja parity', () => {
  it('has matching keys and non-empty copy in all three languages', () => {
    const koKeys = Object.keys(ORACLE_UI.ko).sort();
    expect(Object.keys(ORACLE_UI.en).sort()).toEqual(koKeys);
    expect(Object.keys(ORACLE_UI.ja).sort()).toEqual(koKeys);
    for (const lang of SUPPORTED_LANGS) {
      for (const [key, value] of Object.entries(ORACLE_UI[lang])) {
        if (typeof value === 'string') {
          expect(value.trim().length, `${lang}.${key}`).toBeGreaterThan(0);
        } else {
          expect(value.length, `${lang}.${key}`).toBeGreaterThan(0);
          for (const v of value) expect(v.trim().length, `${lang}.${key}[]`).toBeGreaterThan(0);
        }
      }
    }
  });

  it('has zero Hangul syllables in the Japanese oracle UI copy', () => {
    for (const [key, value] of Object.entries(ORACLE_UI.ja)) {
      const text = typeof value === 'string' ? value : value.join(' ');
      expect(HANGUL.test(text), `oracleUI.ja.${key}: ${text}`).toBe(false);
    }
  });

  it('keeps the required context names in English and Japanese', () => {
    expect(ORACLE_UI.en.obanggiName).toBe('Obanggi Flag Pull');
    expect(ORACLE_UI.en.riceName).toBe('Rice Grain Oracle');
    expect(ORACLE_UI.en.yutName).toBe('Yut Sticks Oracle');
    expect(ORACLE_UI.ko.riceQuickQuestions).toEqual(['연락해 볼까?', '지금 결정해도 될까?', '이번 주 흐름은?']);
    expect(ORACLE_UI.ko.ctaSaju).toBe('내 사주로 더 깊이 보기');
  });
});

describe('oracle routes', () => {
  it('parses the hub and three oracle routes, and rejects unknown ones', () => {
    expect(parseRoute('#/oracle')).toEqual({ name: 'oracle', kind: null });
    expect(parseRoute('#/oracle/obanggi')).toEqual({ name: 'oracle', kind: 'obanggi' });
    expect(parseRoute('#/oracle/rice')).toEqual({ name: 'oracle', kind: 'rice' });
    expect(parseRoute('#/oracle/yut')).toEqual({ name: 'oracle', kind: 'yut' });
    expect(parseRoute('#/oracle/yut/')).toEqual({ name: 'oracle', kind: 'yut' });
    expect(parseRoute('#/oracle/nope')).toEqual({ name: 'notfound' });
    // existing routes untouched
    expect(parseRoute('#/')).toEqual({ name: 'home' });
    expect(parseRoute('#/result')).toEqual({ name: 'result' });
  });
});

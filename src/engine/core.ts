import { getPillarByHangul, SIXTY_PILLARS } from '@fullstackfamily/manseryeok';
import type { BranchChar, ElementKey, StemChar, TenGodKey, YinYang } from './types';

const ELEMENT_BY_KO: Record<string, ElementKey> = {
  목: 'wood',
  화: 'fire',
  토: 'earth',
  금: 'metal',
  수: 'water',
};

const ANIMAL_EN: Record<string, string> = {
  쥐: 'Rat',
  소: 'Ox',
  호랑이: 'Tiger',
  토끼: 'Rabbit',
  용: 'Dragon',
  뱀: 'Snake',
  말: 'Horse',
  양: 'Sheep',
  원숭이: 'Monkey',
  닭: 'Rooster',
  개: 'Dog',
  돼지: 'Pig',
};

const ANIMAL_JA: Record<string, string> = {
  쥐: 'ねずみ',
  소: 'うし',
  호랑이: 'とら',
  토끼: 'うさぎ',
  용: 'たつ',
  뱀: 'へび',
  말: 'うま',
  양: 'ひつじ',
  원숭이: 'さる',
  닭: 'とり',
  개: 'いぬ',
  돼지: 'いのしし',
};

/** Standard Japanese readings of the ten stems (きのえ … みずのと). */
export const STEM_JA: Record<string, string> = {
  갑: 'きのえ',
  을: 'きのと',
  병: 'ひのえ',
  정: 'ひのと',
  무: 'つちのえ',
  기: 'つちのと',
  경: 'かのえ',
  신: 'かのと',
  임: 'みずのえ',
  계: 'みずのと',
};

/** Standard Japanese readings of the twelve branches (ね … いのしし). */
export const BRANCH_JA: Record<string, string> = {
  자: 'ね',
  축: 'うし',
  인: 'とら',
  묘: 'うさぎ',
  진: 'たつ',
  사: 'へび',
  오: 'うま',
  미: 'ひつじ',
  신: 'さる',
  유: 'とり',
  술: 'いぬ',
  해: 'いのしし',
};

/** Exact data for the 10 stems, as shipped by the manseryeok library (KASI-aligned). */
export const STEM_DATA: StemChar[] = SIXTY_PILLARS.slice(0, 10).map((p) => ({
  ko: p.tiangan.hangul,
  hanja: p.tiangan.hanja,
  roman: p.tiangan.romanization ?? '',
  ja: STEM_JA[p.tiangan.hangul] ?? p.tiangan.hangul,
  element: ELEMENT_BY_KO[p.tiangan.element],
  yinYang: p.tiangan.id % 2 === 0 ? 'yang' : 'yin',
}));

/** Exact data for the 12 branches (main qi element + zodiac animal). */
export const BRANCH_DATA: BranchChar[] = SIXTY_PILLARS.slice(0, 12).map((p) => ({
  ko: p.dizhi.hangul,
  hanja: p.dizhi.hanja,
  roman: p.dizhi.romanization ?? '',
  ja: BRANCH_JA[p.dizhi.hangul] ?? p.dizhi.hangul,
  element: ELEMENT_BY_KO[p.dizhi.element],
  yinYang: p.dizhi.id % 2 === 0 ? 'yang' : 'yin',
  animalKo: p.dizhi.animal,
  animalEn: ANIMAL_EN[p.dizhi.animal] ?? p.dizhi.animal,
  animalJa: ANIMAL_JA[p.dizhi.animal] ?? p.dizhi.animal,
}));

const STEM_BY_KO = new Map(STEM_DATA.map((s) => [s.ko, s]));
const BRANCH_BY_KO = new Map(BRANCH_DATA.map((b) => [b.ko, b]));

export function stemFromKo(ko: string): StemChar {
  const s = STEM_BY_KO.get(ko);
  if (!s) throw new Error(`Unknown stem: ${ko}`);
  return s;
}

export function branchFromKo(ko: string): BranchChar {
  const b = BRANCH_BY_KO.get(ko);
  if (!b) throw new Error(`Unknown branch: ${ko}`);
  return b;
}

/** Stem index (0 = 갑 … 9 = 계) for a two-character pillar like '경오'. */
export function splitPillar(hangul: string): { stemKo: string; branchKo: string } {
  if (hangul.length !== 2) throw new Error(`Unexpected pillar: ${hangul}`);
  return { stemKo: hangul[0], branchKo: hangul[1] };
}

export const GENERATES: Record<ElementKey, ElementKey> = {
  wood: 'fire',
  fire: 'earth',
  earth: 'metal',
  metal: 'water',
  water: 'wood',
};

export const CONTROLS: Record<ElementKey, ElementKey> = {
  wood: 'earth',
  earth: 'water',
  water: 'fire',
  fire: 'metal',
  metal: 'wood',
};

/**
 * Ten God (십신) of a character relative to the Day Master.
 * Rule set (standard):
 *  - same element: same polarity = 비견, opposite = 겁재
 *  - Day Master generates target: same = 식신, opposite = 상관
 *  - Day Master controls target: same = 편재, opposite = 정재
 *  - target controls Day Master: same = 편관, opposite = 정관
 *  - target generates Day Master: same = 편인, opposite = 정인
 */
export function getTenGod(
  dayMasterElement: ElementKey,
  dayMasterPolarity: YinYang,
  targetElement: ElementKey,
  targetPolarity: YinYang,
): TenGodKey {
  const same = dayMasterPolarity === targetPolarity;
  if (targetElement === dayMasterElement) return same ? 'bigyeon' : 'geopjae';
  if (GENERATES[dayMasterElement] === targetElement) return same ? 'siksin' : 'sanggwan';
  if (CONTROLS[dayMasterElement] === targetElement) return same ? 'pyeonjae' : 'jeongjae';
  if (CONTROLS[targetElement] === dayMasterElement) return same ? 'pyeongwan' : 'jeonggwan';
  if (GENERATES[targetElement] === dayMasterElement) return same ? 'pyeonin' : 'jeongin';
  throw new Error(`Cannot derive ten god for ${dayMasterElement} → ${targetElement}`);
}

export function pillarRoman(hangul: string): string {
  return getPillarByHangul(hangul)?.combined.romanization ?? hangul;
}

/** Japanese reading of a two-character pillar, e.g. 경오 → かのえうま. */
export function pillarJaReading(hangul: string): string {
  if (hangul.length !== 2) return hangul;
  return `${STEM_JA[hangul[0]] ?? hangul[0]}${BRANCH_JA[hangul[1]] ?? hangul[1]}`;
}

/** 60-pillar id for a two-character pillar. */
export function pillarId(hangul: string): number {
  const p = getPillarByHangul(hangul);
  if (!p) throw new Error(`Unknown pillar: ${hangul}`);
  return p.id;
}

export function pillarByIndex(index: number): { hangul: string; hanja: string; roman: string } {
  const p = SIXTY_PILLARS[((index % 60) + 60) % 60];
  return {
    hangul: p.combined.hangul,
    hanja: p.combined.hanja,
    roman: p.combined.romanization ?? p.combined.hangul,
  };
}

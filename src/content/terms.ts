import type { Lang } from '../engine/types';

/** Display names for the 12 "jeol" (sectional solar terms) the library reports around a birth. */
export const SOLAR_TERM_EN: Record<string, string> = {
  입춘: 'Ipchun (Start of Spring)',
  경칩: 'Gyeongchip (Awakening of Insects)',
  청명: 'Cheongmyeong (Clear and Bright)',
  입하: 'Ipha (Start of Summer)',
  망종: 'Mangjong (Grain in Ear)',
  소서: 'Soseo (Minor Heat)',
  입추: 'Ipchu (Start of Autumn)',
  백로: 'Baengno (White Dew)',
  한로: 'Hallo (Cold Dew)',
  입동: 'Ipdong (Start of Winter)',
  대설: 'Daeseol (Major Snow)',
  소한: 'Sohan (Minor Cold)',
};

/** The same twelve terms under their Japanese 二十四節気 names. */
export const SOLAR_TERM_JA: Record<string, string> = {
  입춘: '立春',
  경칩: '啓蟄',
  청명: '清明',
  입하: '立夏',
  망종: '芒種',
  소서: '小暑',
  입추: '立秋',
  백로: '白露',
  한로: '寒露',
  입동: '立冬',
  대설: '大雪',
  소한: '小寒',
};

export function termName(koName: string, lang: Lang): string {
  if (lang === 'ko') return koName;
  if (lang === 'ja') return SOLAR_TERM_JA[koName] ?? koName;
  return SOLAR_TERM_EN[koName] ?? koName;
}

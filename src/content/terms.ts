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

export function termName(koName: string, lang: 'ko' | 'en'): string {
  if (lang === 'ko') return koName;
  return SOLAR_TERM_EN[koName] ?? koName;
}

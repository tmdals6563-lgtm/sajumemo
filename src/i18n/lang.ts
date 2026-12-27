import type { Lang } from '../engine/types';

/** Maps a BCP-47 language tag (navigator.language) to one of the three UI languages. */
export function langFromTag(tag: string | undefined | null): Lang {
  const t = (tag ?? '').toLowerCase();
  if (t.startsWith('ko')) return 'ko';
  if (t.startsWith('ja')) return 'ja';
  return 'en';
}

export const SUPPORTED_LANGS: Lang[] = ['ko', 'en', 'ja'];

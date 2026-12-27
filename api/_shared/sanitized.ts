/**
 * Server-side gate for the AI report input (M2).
 *
 * The browser builds this object with `buildSanitizedChartPayload` (src/engine/payload.ts).
 * The server RE-VALIDATES it and rejects anything that carries extra keys — so a future
 * client bug or tampering cannot smuggle a nickname, email, raw birth date or city to the
 * AI provider. Keep this schema and SanitizedChartPayload in lock-step.
 */

const TOP_LEVEL_KEYS = [
  'schemaVersion',
  'hasHour',
  'calendarUsed',
  'dayMaster',
  'pillars',
  'elements',
  'tenGods',
  'luck',
  'boundaryUncertain',
] as const;

const ELEMENTS = ['wood', 'fire', 'earth', 'metal', 'water'] as const;
const TEN_GODS = [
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
] as const;
const PILLAR_KEYS = ['year', 'month', 'day', 'hour'] as const;

export class PayloadRejectedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PayloadRejectedError';
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function assertExactKeys(obj: Record<string, unknown>, allowed: readonly string[], where: string): void {
  for (const key of Object.keys(obj)) {
    if (!allowed.includes(key)) {
      throw new PayloadRejectedError(`Unexpected field "${key}" in ${where}. Only calculated chart data may be sent.`);
    }
  }
}

function isOneOf<T extends string>(value: unknown, list: readonly T[]): value is T {
  return typeof value === 'string' && (list as readonly string[]).includes(value);
}

function assertShortText(value: unknown, max: number, where: string): void {
  if (typeof value !== 'string' || value.length === 0 || value.length > max) {
    throw new PayloadRejectedError(`Bad ${where}.`);
  }
}

/** Validates the sanitized chart payload. Throws PayloadRejectedError on any personal-data field. */
export function assertSanitizedChartPayload(input: unknown): void {
  if (!isRecord(input)) throw new PayloadRejectedError('Payload must be an object.');
  assertExactKeys(input, TOP_LEVEL_KEYS, 'payload');
  if (input.schemaVersion !== 'sajumemo.chart.v1') throw new PayloadRejectedError('Unsupported schemaVersion.');
  if (typeof input.hasHour !== 'boolean') throw new PayloadRejectedError('hasHour must be boolean.');
  if (!isOneOf(input.calendarUsed, ['solar', 'lunar'] as const)) {
    throw new PayloadRejectedError('calendarUsed must be solar or lunar.');
  }
  if (typeof input.boundaryUncertain !== 'boolean') throw new PayloadRejectedError('boundaryUncertain must be boolean.');

  // dayMaster
  if (!isRecord(input.dayMaster)) throw new PayloadRejectedError('dayMaster missing.');
  assertExactKeys(input.dayMaster, ['ko', 'hanja', 'ja', 'roman', 'element', 'yinYang'], 'dayMaster');
  if (!isOneOf(input.dayMaster.element, ELEMENTS)) throw new PayloadRejectedError('Bad dayMaster.element.');
  if (!isOneOf(input.dayMaster.yinYang, ['yang', 'yin'] as const)) throw new PayloadRejectedError('Bad dayMaster.yinYang.');
  assertShortText(input.dayMaster.ko, 2, 'dayMaster.ko');
  assertShortText(input.dayMaster.hanja, 2, 'dayMaster.hanja');
  assertShortText(input.dayMaster.ja, 8, 'dayMaster.ja');
  assertShortText(input.dayMaster.roman, 16, 'dayMaster.roman');

  // pillars
  if (!Array.isArray(input.pillars)) throw new PayloadRejectedError('pillars must be an array.');
  const expectedLen = input.hasHour ? 4 : 3;
  if (input.pillars.length !== expectedLen) throw new PayloadRejectedError('Unexpected pillar count.');
  for (const pillar of input.pillars) {
    if (!isRecord(pillar)) throw new PayloadRejectedError('Bad pillar.');
    assertExactKeys(
      pillar,
      [
        'key',
        'stem',
        'branch',
        'stemHanja',
        'branchHanja',
        'stemJa',
        'branchJa',
        'stemElement',
        'branchElement',
        'stemTenGod',
        'branchTenGod',
      ],
      'pillar',
    );
    if (!isOneOf(pillar.key, PILLAR_KEYS)) throw new PayloadRejectedError('Bad pillar.key.');
    if (!isOneOf(pillar.stemElement, ELEMENTS) || !isOneOf(pillar.branchElement, ELEMENTS)) {
      throw new PayloadRejectedError('Bad pillar element.');
    }
    if (!(pillar.stemTenGod === null || isOneOf(pillar.stemTenGod, TEN_GODS))) {
      throw new PayloadRejectedError('Bad stemTenGod.');
    }
    if (!isOneOf(pillar.branchTenGod, TEN_GODS)) throw new PayloadRejectedError('Bad branchTenGod.');
    assertShortText(pillar.stem, 2, 'pillar.stem');
    assertShortText(pillar.branch, 2, 'pillar.branch');
    assertShortText(pillar.stemHanja, 2, 'pillar.stemHanja');
    assertShortText(pillar.branchHanja, 2, 'pillar.branchHanja');
    assertShortText(pillar.stemJa, 8, 'pillar.stemJa');
    assertShortText(pillar.branchJa, 8, 'pillar.branchJa');
  }

  // elements
  if (!isRecord(input.elements) || !isRecord(input.elements.counts)) throw new PayloadRejectedError('elements missing.');
  assertExactKeys(input.elements, ['counts', 'total'], 'elements');
  assertExactKeys(input.elements.counts, ELEMENTS, 'elements.counts');
  for (const el of ELEMENTS) {
    const n = input.elements.counts[el];
    if (typeof n !== 'number' || !Number.isInteger(n) || n < 0 || n > 8) throw new PayloadRejectedError('Bad element count.');
  }
  if (typeof input.elements.total !== 'number' || input.elements.total !== expectedLen * 2) {
    throw new PayloadRejectedError('Bad elements.total.');
  }

  // tenGods
  if (!Array.isArray(input.tenGods)) throw new PayloadRejectedError('tenGods must be an array.');
  for (const god of input.tenGods) {
    if (!isRecord(god)) throw new PayloadRejectedError('Bad tenGod entry.');
    assertExactKeys(god, ['key', 'count'], 'tenGods[]');
    if (!isOneOf(god.key, TEN_GODS)) throw new PayloadRejectedError('Bad tenGod key.');
    if (typeof god.count !== 'number' || !Number.isInteger(god.count) || god.count < 0 || god.count > 7) {
      throw new PayloadRejectedError('Bad tenGod count.');
    }
  }

  // luck
  if (!isRecord(input.luck)) throw new PayloadRejectedError('luck missing.');
  assertExactKeys(input.luck, ['direction', 'startAgeMonths', 'cycles'], 'luck');
  if (!isOneOf(input.luck.direction, ['forward', 'backward'] as const)) throw new PayloadRejectedError('Bad luck.direction.');
  if (
    typeof input.luck.startAgeMonths !== 'number' ||
    !Number.isInteger(input.luck.startAgeMonths) ||
    input.luck.startAgeMonths < 0 ||
    input.luck.startAgeMonths > 1200
  ) {
    throw new PayloadRejectedError('Bad luck.startAgeMonths.');
  }
  if (!Array.isArray(input.luck.cycles) || input.luck.cycles.length > 10) {
    throw new PayloadRejectedError('Bad luck.cycles.');
  }
  for (const cycle of input.luck.cycles) {
    if (!isRecord(cycle)) throw new PayloadRejectedError('Bad luck cycle pillar.');
    assertExactKeys(cycle, ['ko', 'hanja', 'ja', 'roman'], 'luck.cycles[]');
    assertShortText(cycle.ko, 2, 'luck.cycles[].ko');
    assertShortText(cycle.hanja, 2, 'luck.cycles[].hanja');
    assertShortText(cycle.ja, 12, 'luck.cycles[].ja');
    assertShortText(cycle.roman, 24, 'luck.cycles[].roman');
  }
}

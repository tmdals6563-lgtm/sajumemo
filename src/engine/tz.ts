/**
 * UTC offset (minutes, east-positive) of a wall-clock date-time in an IANA time zone.
 * Uses the browser's built-in Intl time-zone data, so historical DST rules for the
 * city apply (e.g. New York EDT −240 vs EST −300).
 */
export function getUtcOffsetMinutes(
  tz: string,
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
): number {
  const guess = Date.UTC(year, month - 1, day, hour, minute);
  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone: tz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  });
  const readAsUtc = (ms: number): number => {
    const parts = fmt.formatToParts(new Date(ms));
    const get = (type: string): number => Number(parts.find((p) => p.type === type)?.value ?? '0');
    return Date.UTC(get('year'), get('month') - 1, get('day'), get('hour'), get('minute'), get('second'));
  };
  let offset = readAsUtc(guess) - guess;
  // One refinement pass handles offsets that straddle DST changes.
  const refined = readAsUtc(guess - offset) - (guess - offset);
  if (refined !== offset) offset = refined;
  return Math.round(offset / 60000);
}

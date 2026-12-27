import { termName } from '../content/terms';
import { format, useApp } from '../state/AppContext';

const p2 = (n: number): string => String(n).padStart(2, '0');

export function CalculationDetails() {
  const { t, lang, chart } = useApp();
  if (!chart) return null;
  const { calculation: c, city } = chart;

  const rows: Array<{ label: string; value: string }> = [];

  if (chart.hasHour && c.correctedTime && c.inputHour !== null && c.inputMinute !== null) {
    rows.push({
      label: t.calcTrueSolar,
      value: format(t.calcTrueSolarValue, {
        input: `${p2(c.inputHour)}:${p2(c.inputMinute)}`,
        corrected: `${p2(c.correctedTime.hour)}:${p2(c.correctedTime.minute)}`,
      }),
    });
    if (c.equationOfTimeSeconds !== null) {
      const eot = c.equationOfTimeSeconds;
      const abs = Math.abs(eot);
      rows.push({
        label: t.calcEot,
        value: format(t.calcEotValue, {
          sign: eot >= 0 ? '+' : '−',
          minutes: Math.floor(abs / 60),
          seconds: Math.round(abs % 60),
        }),
      });
    }
  }

  const lonText = `${Math.abs(c.cityLon).toFixed(2)}°${c.cityLon >= 0 ? 'E' : 'W'}`;
  const cityName = lang === 'ko' ? city.ko : lang === 'ja' ? city.ja : city.en;
  rows.push({
    label: t.calcCity,
    value: format(t.calcCityValue, { city: cityName, lon: lonText }),
  });

  if (c.clockBasis === 'korea-legal') {
    rows.push({ label: t.calcClock, value: t.calcClockKorea });
  } else {
    const abs = Math.abs(c.tzOffsetMinutes);
    rows.push({
      label: t.calcClock,
      value: format(t.calcClockFixed, {
        sign: c.tzOffsetMinutes >= 0 ? '+' : '−',
        hours: p2(Math.floor(abs / 60)),
        mins: p2(abs % 60),
      }),
    });
  }

  const solar = `${chart.solarDate.year}-${p2(chart.solarDate.month)}-${p2(chart.solarDate.day)}`;
  const leapSuffix = lang === 'ko' ? ' (윤달)' : lang === 'ja' ? '（閏月）' : ' (leap)';
  const lunar = `${chart.lunarDate.year}-${p2(chart.lunarDate.month)}-${p2(chart.lunarDate.day)}${chart.lunarDate.isLeapMonth ? leapSuffix : ''}`;
  rows.push({ label: t.calcLunar, value: format(t.calcLunarValue, { solar, lunar }) });

  const boundary = c.boundary;
  let boundaryNote: string | null = null;
  if (boundary) {
    const time = `${p2(boundary.at.hour)}:${p2(boundary.at.minute)}`;
    const term = termName(boundary.termKo, lang);
    if (chart.hasHour && boundary.nearBoundary) {
      boundaryNote = format(t.calcBoundaryNear, { term, time });
    } else if (!chart.hasHour) {
      boundaryNote = format(t.calcBoundaryNoon, { term, time });
    }
  }

  return (
    <details className="calc-details" data-testid="calc-details">
      <summary>{t.calcDetailsSummary}</summary>
      <dl className="calc-list">
        {rows.map((row) => (
          <div key={row.label} className="calc-row">
            <dt>{row.label}</dt>
            <dd>{row.value}</dd>
          </div>
        ))}
      </dl>
      {boundaryNote && <p className="calc-boundary">{boundaryNote}</p>}
    </details>
  );
}

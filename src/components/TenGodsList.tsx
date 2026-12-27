import { TEN_GOD_CONTENT } from '../content/tenGods';
import { useApp } from '../state/AppContext';

export function TenGodsList() {
  const { lang, chart } = useApp();
  if (!chart) return null;
  const total = chart.tenGods.reduce((sum, t) => sum + t.count, 0);

  return (
    <ul className="tengod-list" data-testid="tengod-list">
      {chart.tenGods.map((item, index) => {
        const copy = TEN_GOD_CONTENT[item.key][lang];
        return (
          <li key={item.key} className={`tengod-row ${index === 0 && item.count > 1 ? 'tengod-top' : ''}`}>
            <div className="tengod-head">
              <span className="tengod-hanja" aria-hidden="true">
                {copy.hanja}
              </span>
              <span className="tengod-name">
                <strong>{copy.name}</strong>
                <small>{copy.roman}</small>
              </span>
              <span className="tengod-count">
                ×{item.count}
                <span className="sr-only"> ({Math.round((item.count / total) * 100)}%)</span>
              </span>
            </div>
            <p className="tengod-line">{copy.line}</p>
          </li>
        );
      })}
    </ul>
  );
}

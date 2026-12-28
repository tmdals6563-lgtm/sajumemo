/**
 * Traditional oracle illustrations (inline SVG, no external assets).
 *
 * - `ObanggiIcon`: five cloth flags (blue · red · yellow · white · black) tied to wooden poles.
 * - `RiceIcon`: a brass bowl (놋그릇) with a mound of rice and falling grains.
 * - `YutIcon`: four wooden yut sticks, two showing the flat-side marks.
 */

const FLAG_COLORS: Array<{ cloth: string; stroke: string }> = [
  { cloth: '#2f5b7c', stroke: 'rgba(20,24,30,0.35)' }, // 청
  { cloth: '#b2432f', stroke: 'rgba(20,24,30,0.3)' }, // 홍
  { cloth: '#c9a14e', stroke: 'rgba(20,24,30,0.3)' }, // 황
  { cloth: '#f3ecd9', stroke: 'rgba(40,34,26,0.45)' }, // 백
  { cloth: '#2c2a27', stroke: 'rgba(0,0,0,0.4)' }, // 흑
];

export function ObanggiIcon({ size = 44 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      {FLAG_COLORS.map((c, i) => {
        const k = i - 2; // -2..2
        const angle = k * 8.5;
        const px = 24 + k * 3.4;
        return (
          <g key={i} transform={`rotate(${angle} 24 44) translate(${px} 9)`}>
            <path d="M0 0V35" stroke="#6b4f2a" strokeWidth="1.7" strokeLinecap="round" />
            <rect x="-1.6" y="3" width="3.2" height="2.8" rx="0.6" fill="#9d3c2c" />
            <path
              d="M0 4.6 L12.5 6.6 L12.5 15.6 L0 13.8 Z"
              fill={c.cloth}
              stroke={c.stroke}
              strokeWidth="0.7"
              strokeLinejoin="round"
            />
            <path d="M2 8.4 L10.5 9.6" stroke="rgba(255,255,255,0.24)" strokeWidth="0.8" strokeLinecap="round" />
          </g>
        );
      })}
    </svg>
  );
}

export function RiceIcon({ size = 44 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="oi-brass" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#d9b264" />
          <stop offset="0.55" stopColor="#ab8038" />
          <stop offset="1" stopColor="#7a5826" />
        </linearGradient>
      </defs>
      {/* falling grains */}
      <g fill="#fbf5e6" stroke="rgba(60,48,28,0.32)" strokeWidth="0.55">
        <ellipse cx="14" cy="9" rx="2.7" ry="1.2" transform="rotate(-28 14 9)" />
        <ellipse cx="23.5" cy="5.5" rx="2.7" ry="1.2" transform="rotate(14 23.5 5.5)" />
        <ellipse cx="33" cy="9.5" rx="2.7" ry="1.2" transform="rotate(-8 33 9.5)" />
        <ellipse cx="19" cy="13.5" rx="2.5" ry="1.1" transform="rotate(26 19 13.5)" />
        <ellipse cx="29.5" cy="13.8" rx="2.5" ry="1.1" transform="rotate(-24 29.5 13.8)" />
      </g>
      {/* rice mound */}
      <path
        d="M12.5 22.5 C14 17.5 18 15 24 15 C30 15 34 17.5 35.5 22.5 Z"
        fill="#fbf6ea"
        stroke="rgba(60,48,28,0.28)"
        strokeWidth="0.7"
      />
      {/* brass bowl */}
      <path
        d="M7.5 22.5 H40.5 C40.5 31.5 33.6 38 24 38 C14.4 38 7.5 31.5 7.5 22.5 Z"
        fill="url(#oi-brass)"
        stroke="rgba(50,38,18,0.45)"
        strokeWidth="0.9"
        strokeLinejoin="round"
      />
      <ellipse cx="24" cy="22.5" rx="16.5" ry="2.9" fill="none" stroke="#f2dfae" strokeWidth="1.1" />
      <path d="M17.5 38 H30.5 L28.8 42.4 H19.2 Z" fill="#7a5826" stroke="rgba(50,38,18,0.4)" strokeWidth="0.7" />
      <path
        d="M12 26.5 C15 31.5 19.5 34.3 24.5 34.5"
        fill="none"
        stroke="rgba(255,240,200,0.6)"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function YutIcon({ size = 44 }: { size?: number }) {
  const sticks = [
    { x: 8.5, rot: -13, dots: true },
    { x: 17, rot: -4.5, dots: false },
    { x: 25.5, rot: 4.5, dots: true },
    { x: 34, rot: 13, dots: false },
  ];
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="oi-yut" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#c99a4e" />
          <stop offset="0.45" stopColor="#e3c07a" />
          <stop offset="1" stopColor="#a57c3a" />
        </linearGradient>
      </defs>
      {sticks.map((s, i) => (
        <g key={i} transform={`rotate(${s.rot} ${s.x + 2.6} 24)`}>
          <rect
            x={s.x}
            y="5"
            width="5.2"
            height="38"
            rx="2.6"
            fill="url(#oi-yut)"
            stroke="rgba(56,40,16,0.5)"
            strokeWidth="0.7"
          />
          <path d={`M${s.x + 1.5} 9 V40`} stroke="rgba(255,244,214,0.45)" strokeWidth="0.7" strokeLinecap="round" />
          {s.dots ? (
            <>
              <circle cx={s.x + 2.6} cy="17" r="1.15" fill="#6b4c20" />
              <circle cx={s.x + 2.6} cy="29" r="1.15" fill="#6b4c20" />
            </>
          ) : (
            <path
              d={`M${s.x + 1.5} 16 C${s.x + 3.6} 18 ${s.x + 1.6} 26 ${s.x + 3.6} 31`}
              fill="none"
              stroke="rgba(96,68,28,0.5)"
              strokeWidth="0.7"
              strokeLinecap="round"
            />
          )}
        </g>
      ))}
    </svg>
  );
}

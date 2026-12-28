export function BrandMark({ size = 36 }: { size?: number }) {
  return (
    <svg
      className="brand-mark"
      width={size}
      height={size}
      viewBox="0 0 64 64"
      role="img"
      aria-hidden="true"
      focusable="false"
    >
      {/* a square carved seal (낙관): cinnabar face, inner ring, four pillar strokes */}
      <rect x="2" y="2" width="60" height="60" rx="3" fill="var(--seal)" />
      <rect
        x="6.5"
        y="6.5"
        width="51"
        height="51"
        rx="1.5"
        fill="none"
        stroke="var(--seal-ink-contrast)"
        strokeOpacity="0.55"
        strokeWidth="1.6"
      />
      <rect x="16" y="20" width="5.4" height="24" rx="1.2" fill="var(--seal-ink-contrast)" />
      <rect x="25.6" y="14" width="5.4" height="36" rx="1.2" fill="var(--seal-ink-contrast)" />
      <rect x="35.2" y="23" width="5.4" height="21" rx="1.2" fill="var(--seal-ink-contrast)" />
      <rect x="44.8" y="17" width="5.4" height="30" rx="1.2" fill="var(--seal-ink-contrast)" />
    </svg>
  );
}

/** A small Korean seal (낙관) stamp — one carved character in cinnabar red. */
export function SealStamp({ glyph = '命', size = 26 }: { glyph?: string; size?: number }) {
  return (
    <span
      className="seal-stamp"
      style={{ width: size, height: size, fontSize: Math.round(size * 0.56) }}
      aria-hidden="true"
    >
      {glyph}
    </span>
  );
}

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
      <rect x="2" y="2" width="60" height="60" rx="13" fill="var(--seal)" />
      <rect x="15" y="19" width="6" height="26" rx="1.5" fill="var(--seal-ink-contrast)" />
      <rect x="25" y="13" width="6" height="38" rx="1.5" fill="var(--seal-ink-contrast)" />
      <rect x="35" y="23" width="6" height="22" rx="1.5" fill="var(--seal-ink-contrast)" />
      <rect x="45" y="17" width="6" height="30" rx="1.5" fill="var(--seal-ink-contrast)" />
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

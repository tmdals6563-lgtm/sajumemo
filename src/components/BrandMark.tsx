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

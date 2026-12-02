interface BrandMarkProps {
  size?: number;
  variant?: 'default' | 'inverted';
  className?: string;
}

/**
 * Original MuraiCare emblem: three progressive queue bars paired with a
 * completion check mark, signifying orderly turn-by-turn care.
 */
export function BrandMark({
  size = 36,
  variant = 'default',
  className = '',
}: BrandMarkProps) {
  const bg = variant === 'inverted' ? '#D0E787' : '#173D36';
  const barMuted = variant === 'inverted' ? '#173D36' : '#DCE7D7';
  const accent = variant === 'inverted' ? '#173D36' : '#D0E787';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="32" height="32" rx="8" fill={bg} />
      <rect
        x="7"
        y="8.5"
        width="11"
        height="2.6"
        rx="1.3"
        fill={barMuted}
        fillOpacity={variant === 'inverted' ? 0.45 : 0.65}
      />
      <rect
        x="7"
        y="14.2"
        width="8.5"
        height="2.6"
        rx="1.3"
        fill={barMuted}
        fillOpacity={variant === 'inverted' ? 0.7 : 0.9}
      />
      <rect x="7" y="19.9" width="6" height="2.6" rx="1.3" fill={accent} />
      <path
        d="M16.5 20.5L19.5 23.5L25.5 16.5"
        stroke={accent}
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}


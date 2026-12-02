import { BrandMark } from './BrandMark';

interface BrandLogoProps {
  tone?: 'light' | 'dark';
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
  className?: string;
}

const sizeMap = {
  sm: { icon: 28, title: 'text-base', tag: 'text-[11px]' },
  md: { icon: 36, title: 'text-lg', tag: 'text-xs' },
  lg: { icon: 44, title: 'text-2xl', tag: 'text-xs' },
};

export function BrandLogo({
  tone = 'light',
  size = 'md',
  showTagline = false,
  className = '',
}: BrandLogoProps) {
  const cfg = sizeMap[size];
  const titleColor = tone === 'dark' ? 'text-[#F5F2EB]' : 'text-[#182320]';
  const tagColor = tone === 'dark' ? 'text-[#DCE7D7]/80' : 'text-[#4F5D57]';

  return (
    <span className={`inline-flex items-center gap-3 ${className}`}>
      <BrandMark
        size={cfg.icon}
        variant={tone === 'dark' ? 'inverted' : 'default'}
        className="shrink-0"
      />
      <span className="flex flex-col leading-tight">
        <span
          className={`font-heading font-bold tracking-tight ${cfg.title} ${titleColor}`}
        >
          MuraiCare
        </span>
        {showTagline ? (
          <span className={`font-medium ${cfg.tag} ${tagColor}`}>
            Every turn matters.
          </span>
        ) : null}
      </span>
    </span>
  );
}


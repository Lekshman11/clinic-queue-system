import type { ReactNode } from 'react';

type BadgeTone = 'teal' | 'slate' | 'amber' | 'emerald';

interface BadgeProps {
  tone?: BadgeTone;
  children: ReactNode;
  className?: string;
}

const toneClasses: Record<BadgeTone, string> = {
  teal: 'bg-[#DCE7D7] text-[#173D36] border-[#C4D5BC]',
  slate: 'bg-[#F5F2EB] text-[#4F5D57] border-[#DCD8CE]',
  amber: 'bg-[#FBF2EC] text-[#8F4A2B] border-[#E7C6B3]',
  emerald: 'bg-[#173D36] text-[#F5F2EB] border-[#173D36]',
};

export function Badge({ tone = 'slate', children, className = '' }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-0.5 text-xs font-medium ${toneClasses[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

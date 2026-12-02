import type { ReactNode } from 'react';

interface CardProps {
  children: ReactNode;
  className?: string;
}

export function Card({ children, className = '' }: CardProps) {
  return (
    <div
      className={`rounded-xl border border-[#DCD8CE] bg-white p-6 ${className}`}
    >
      {children}
    </div>
  );
}

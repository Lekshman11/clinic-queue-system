import type { ButtonHTMLAttributes, ReactNode } from 'react';

type ButtonVariant = 'primary' | 'secondary' | 'ghost';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  children: ReactNode;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-[#173D36] text-[#F5F2EB] hover:bg-[#112E29] active:bg-[#0D2420] border border-transparent',
  secondary:
    'bg-white text-[#182320] hover:bg-[#FAF8F4] active:bg-[#EFECE4] border border-[#DCD8CE]',
  ghost:
    'bg-transparent text-[#182320] hover:bg-[#DCE7D7]/50 active:bg-[#DCE7D7] border border-transparent',
};

export function Button({
  variant = 'primary',
  className = '',
  type = 'button',
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${variantClasses[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

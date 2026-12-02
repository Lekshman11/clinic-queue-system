import type { InputHTMLAttributes } from 'react';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  hint?: string;
}

export function Input({
  label,
  error,
  hint,
  id,
  className = '',
  ...props
}: InputProps) {
  const inputId = id ?? label.toLowerCase().replace(/\s+/g, '-');

  return (
    <div className="flex flex-col gap-1.5">
      <label
        htmlFor={inputId}
        className="text-sm font-medium text-[#182320]"
      >
        {label}
      </label>
      <input
        id={inputId}
        className={`min-h-[44px] w-full rounded-lg border bg-white px-3.5 py-2 text-sm text-[#182320] placeholder:text-[#7A8681] transition-colors focus:border-[#173D36] focus:outline-none ${
          error ? 'border-[#C77C59]' : 'border-[#DCD8CE]'
        } ${className}`}
        aria-invalid={error ? 'true' : undefined}
        {...props}
      />
      {hint && !error ? (
        <p className="text-xs text-[#4F5D57]">{hint}</p>
      ) : null}
      {error ? (
        <p className="text-xs font-medium text-[#9D4E2E]" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

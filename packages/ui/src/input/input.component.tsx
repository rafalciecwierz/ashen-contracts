import { useId, type InputHTMLAttributes } from 'react';
import { cn } from '../utils/cn';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export function Input({ label, error, id, className, ...rest }: InputProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const errorId = `${inputId}-error`;

  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label
          htmlFor={inputId}
          className="font-heading text-small text-ink-muted"
        >
          {label}
        </label>
      )}
      <input
        id={inputId}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        className={cn(
          'min-h-12 border bg-well px-4 font-body text-body text-ink shadow-inset transition-colors placeholder:text-ink-muted motion-reduce:transition-none',
          'focus:ring-2 focus:ring-focus/35 focus:outline-none',
          // an invalid field keeps its red border while focused, so the error stays visible
          error
            ? 'border-danger'
            : 'border-frame-lo hover:border-frame focus:border-focus',
          className,
        )}
        {...rest}
      />
      {error && (
        <span id={errorId} className="text-small text-error">
          {error}
        </span>
      )}
    </div>
  );
}

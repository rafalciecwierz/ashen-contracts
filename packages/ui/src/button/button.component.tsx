import type { ButtonHTMLAttributes } from 'react';
import { cn } from '../utils/cn';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary';
  /** Defaults to `'button'`, so a button in a form never submits it by accident. */
  type?: 'button' | 'submit' | 'reset';
}

const variantStyles = {
  primary: 'bg-primary hover:bg-primary-hi text-on-primary border-transparent',
  secondary:
    'bg-transparent hover:bg-surface-raised text-frame-hi border-frame',
};

export function Button({
  variant = 'primary',
  type = 'button',
  className,
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        'px-5 py-2 rounded-sm font-semibold font-body border cursor-pointer transition-colors',
        variantStyles[variant],
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

import type { ButtonHTMLAttributes } from 'react';
import { Slot } from 'radix-ui';
import { cn } from '../utils/cn';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary';
  /** Defaults to `'button'`, so a button in a form never submits it by accident. */
  type?: 'button' | 'submit' | 'reset';
  /**
   * Render the single child (e.g. a Next.js `<Link>`) with the button's look instead of a
   * `<button>`, so a navigation keeps link semantics. `type` is ignored then.
   */
  asChild?: boolean;
}

// The notched shape is drawn by ::before (border colour) and ::after (fill, 1px inside),
// both clipped; the element itself stays unclipped so the focus outline shows.
const base =
  'relative isolate inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 px-8 font-heading text-body no-underline select-none ' +
  'before:absolute before:inset-0 before:-z-10 before:clip-notch after:absolute after:inset-px after:-z-10 after:clip-notch ' +
  'transition-[filter] hover:brightness-115 active:translate-y-px motion-reduce:transition-none ' +
  'focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus ' +
  'disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:brightness-100 aria-disabled:cursor-not-allowed aria-disabled:opacity-45';

const variantStyles = {
  primary:
    'text-on-primary before:bg-primary-hi after:bg-linear-to-b after:from-primary-hi after:to-primary',
  secondary:
    'text-ink before:bg-frame after:bg-linear-to-b after:from-surface-raised after:to-surface',
};

export function Button({
  variant = 'primary',
  type = 'button',
  asChild = false,
  className,
  children,
  ...rest
}: ButtonProps) {
  const classes = cn(base, variantStyles[variant], className);

  if (asChild) {
    return (
      <Slot.Root className={classes} {...rest}>
        {children}
      </Slot.Root>
    );
  }

  return (
    <button type={type} className={classes} {...rest}>
      {children}
    </button>
  );
}

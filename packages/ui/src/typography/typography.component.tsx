import type { HTMLAttributes } from 'react';
import { cn } from '../utils/cn';

export type TypographyVariant =
  'h1' | 'h2' | 'h3' | 'body' | 'small' | 'caption';

export type TypographyTag =
  | 'h1'
  | 'h2'
  | 'h3'
  | 'h4'
  | 'h5'
  | 'h6'
  | 'p'
  | 'span'
  | 'small'
  | 'legend'
  | 'figcaption'
  | 'div';

export interface TypographyProps extends HTMLAttributes<HTMLElement> {
  /** The look: a step of the type scale in theme.css. */
  variant?: TypographyVariant;
  /**
   * The element, when it differs from the variant's default: the heading level follows the
   * document outline, the look follows the design, so a page title can be an `h1` styled `h2`.
   */
  as?: TypographyTag;
  /** `muted` for secondary text, `error` for a message about a problem. */
  tone?: 'ink' | 'muted' | 'error';
}

const variantStyles: Record<TypographyVariant, string> = {
  h1: 'font-heading text-h1',
  h2: 'font-heading text-h2',
  h3: 'font-heading text-h3',
  body: 'font-body text-body',
  small: 'font-body text-small',
  caption: 'font-body text-small italic',
};

const defaultTags: Record<TypographyVariant, TypographyTag> = {
  h1: 'h1',
  h2: 'h2',
  h3: 'h3',
  body: 'p',
  small: 'p',
  caption: 'p',
};

const toneStyles = {
  ink: 'text-ink',
  muted: 'text-ink-muted',
  error: 'text-error',
};

export function Typography({
  variant = 'body',
  as,
  tone = variant === 'caption' ? 'muted' : 'ink',
  className,
  ...rest
}: TypographyProps) {
  const Element = as ?? defaultTags[variant];
  return (
    <Element
      className={cn(variantStyles[variant], toneStyles[tone], className)}
      {...rest}
    />
  );
}

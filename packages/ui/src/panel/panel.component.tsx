import type { HTMLAttributes } from 'react';
import { Spikes } from '../ornaments/spikes.component';
import { cn } from '../utils/cn';

export interface PanelProps extends HTMLAttributes<HTMLElement> {
  /** The element to render; `section` for a titled region, `div` otherwise. */
  as?: 'div' | 'section' | 'article' | 'aside';
  /** Bronze spikes on the corners: for the one main panel of a screen, not for every box. */
  ornate?: boolean;
}

export function Panel({
  as: Element = 'div',
  ornate = false,
  className,
  children,
  ...rest
}: PanelProps) {
  return (
    <Element
      className={cn(
        'relative border border-frame bg-linear-to-b from-surface-raised to-surface p-6 text-ink shadow-frame',
        ornate && 'm-3',
        className,
      )}
      {...rest}
    >
      {ornate && <Spikes />}
      {children}
    </Element>
  );
}

import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

/**
 * tailwind-merge only knows Tailwind's default scales, and reads an unknown `text-*` as a colour,
 * so `text-small text-ink` would lose the size. These are the type, shadow and text-shadow names from
 * theme.css; add a new one here when you add it there.
 */
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: ['small', 'body', 'h3', 'h2', 'h1'],
      shadow: ['panel', 'inset', 'frame', 'bar'],
      'text-shadow': ['halo'],
    },
  },
});

/**
 * Joins class names (clsx: strings, conditionals, arrays) and resolves Tailwind
 * conflicts so the last one wins: `cn('bg-primary', 'bg-danger-lo')` is `'bg-danger-lo'`.
 * Components pass their own classes first and the caller's `className` last.
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

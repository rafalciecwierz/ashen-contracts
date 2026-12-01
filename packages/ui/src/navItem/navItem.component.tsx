import type { AnchorHTMLAttributes, ReactNode } from 'react';
import { Slot } from 'radix-ui';
import { cn } from '../utils/cn';

export interface NavItemProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  /** An icon (decorative, `aria-hidden`) shown in the diamond socket. */
  icon: ReactNode;
  /** The page this item leads to is the one shown: sets `aria-current="page"`. */
  current?: boolean;
  /**
   * Not available yet: rendered as plain text, not a link, so it is neither focusable nor
   * announced as something to follow. `hint` says why ("unlocks later").
   */
  locked?: boolean;
  hint?: ReactNode;
  /**
   * Render the single child (e.g. a Next.js `<Link>`) as the plaque, with the socket inserted
   * before its text. `hint` is not shown then.
   */
  asChild?: boolean;
}

// The plaque shape is drawn by ::before (border colour) and ::after (fill, 1px inside), as in
// Button, so the clip-path doesn't clip the focus outline.
const plaque =
  'group relative isolate flex min-h-14 items-center gap-3 py-2 pr-7 pl-2 font-heading text-body no-underline ' +
  'before:absolute before:inset-0 before:-z-10 before:clip-plaque before:bg-frame-lo ' +
  'after:absolute after:inset-px after:-z-10 after:clip-plaque after:bg-linear-to-r after:from-surface-raised after:to-surface';

const link =
  'cursor-pointer text-ink-muted transition-colors hover:text-ink hover:before:bg-frame motion-reduce:transition-none ' +
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ' +
  'aria-[current=page]:text-energy-hi aria-[current=page]:before:bg-frame-hi ' +
  'aria-[current=page]:after:from-[color-mix(in_oklab,var(--color-danger-lo)_35%,var(--color-surface))]';

function Socket({ icon, dim }: { icon: ReactNode; dim?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'grid size-10 shrink-0 rotate-45 place-items-center border border-frame bg-radial from-surface-raised to-well text-ink-muted',
        'group-aria-[current=page]:border-energy-hi group-aria-[current=page]:text-energy-hi group-aria-[current=page]:shadow-[0_0_12px_var(--color-energy)]',
        dim && 'border-frame-lo text-common',
      )}
    >
      <span className="-rotate-45">{icon}</span>
    </span>
  );
}

export function NavItem({
  icon,
  current = false,
  locked = false,
  hint,
  asChild = false,
  className,
  children,
  ...rest
}: NavItemProps) {
  const label = (
    <span>
      {children}
      {hint && (
        <small className="block font-body text-small italic">{hint}</small>
      )}
    </span>
  );

  if (locked) {
    return (
      <span className={cn(plaque, 'cursor-not-allowed text-common', className)}>
        <Socket icon={icon} dim />
        {label}
      </span>
    );
  }

  const shared = {
    className: cn(plaque, link, className),
    'aria-current': current ? ('page' as const) : undefined,
    ...rest,
  };

  if (asChild) {
    return (
      <Slot.Root {...shared}>
        <Socket icon={icon} />
        <Slot.Slottable>{children}</Slot.Slottable>
      </Slot.Root>
    );
  }

  return (
    <a {...shared}>
      <Socket icon={icon} />
      {label}
    </a>
  );
}

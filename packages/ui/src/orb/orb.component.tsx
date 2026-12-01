import type { HTMLAttributes } from 'react';
import { cn } from '../utils/cn';

export interface OrbProps extends Omit<HTMLAttributes<HTMLDivElement>, 'role'> {
  value: number;
  max: number;
  /** The accessible name, and the word under the number on the large orb. */
  label: string;
  /** What a screen reader announces instead of the bare number, e.g. a translated "54 of 100". */
  valueText?: string;
  /** `lg` for the game's left column, `sm` for the mobile top bar (the number sits beside it). */
  size?: 'lg' | 'sm';
}

// A wave strip twice the liquid's width, sitting on its top edge. Its path repeats every half,
// so sliding it left by half its width (the `wave` keyframes) loops without a seam.
function Wave({ className }: { className: string }) {
  return (
    <svg
      viewBox="0 0 200 10"
      preserveAspectRatio="none"
      className={cn('absolute bottom-full left-0 w-[200%]', className)}
    >
      <path
        fill="currentColor"
        d="M0 5Q12.5 0 25 5T50 5T75 5T100 5T125 5T150 5T175 5T200 5V10H0Z"
      />
    </svg>
  );
}

export function Orb({
  value,
  max,
  label,
  valueText,
  size = 'lg',
  className,
  ...rest
}: OrbProps) {
  const clamped = Math.min(Math.max(value, 0), max);
  const fill = max > 0 ? (clamped / max) * 100 : 0;
  const large = size === 'lg';

  return (
    <div
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={clamped}
      aria-valuetext={valueText}
      className={cn(
        large ? 'relative size-[170px]' : 'inline-flex items-center gap-2',
        className,
      )}
      {...rest}
    >
      <div
        className={cn(
          'overflow-hidden rounded-full bg-radial-[at_50%_40%] from-surface-raised to-well shadow-inset',
          large
            ? 'absolute inset-3.5'
            : 'relative size-[30px] shrink-0 ring-2 ring-frame ring-offset-1 ring-offset-well',
        )}
      >
        <div
          data-testid="orb-liquid"
          className="absolute -inset-x-1/2 bottom-0 bg-[radial-gradient(ellipse_at_50%_0%,var(--color-energy-hi),var(--color-energy)_30%,var(--color-energy-lo)_70%,var(--color-well))] motion-safe:transition-[height] motion-safe:duration-600 motion-safe:ease-settle"
          style={{ height: `${fill}%` }}
        >
          {large && fill > 0 && (
            <div data-testid="orb-surface" aria-hidden="true">
              <Wave className="h-4 text-energy/70 motion-safe:animate-wave motion-safe:[animation-direction:reverse] motion-safe:[animation-duration:19s]" />
              <Wave className="h-3 text-energy-hi motion-safe:animate-wave" />
            </div>
          )}
        </div>
        {large && (
          <div className="absolute top-[10%] left-[20%] h-[22%] w-[35%] rounded-full bg-radial from-ink/30 to-transparent to-70%" />
        )}
      </div>
      {large && (
        <div className="absolute inset-0 rounded-full bg-conic-[from_200deg] from-frame-hi via-frame-lo to-frame-hi shadow-panel [mask:radial-gradient(circle,transparent_66%,#000_67%)]" />
      )}
      <span
        aria-hidden="true"
        className={cn(
          'font-heading',
          large
            ? 'absolute inset-0 grid place-content-center text-center text-h2 text-ink text-shadow-halo'
            : 'text-small text-energy-hi',
        )}
      >
        {large ? clamped : `${clamped}/${max}`}
        {large && (
          <small className="-mt-1 block font-body text-small lowercase italic">
            {label}
          </small>
        )}
      </span>
    </div>
  );
}

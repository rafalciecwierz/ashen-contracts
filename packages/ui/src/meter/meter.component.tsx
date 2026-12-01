import { useId, type HTMLAttributes } from 'react';
import { cn } from '../utils/cn';

export interface MeterProps extends Omit<
  HTMLAttributes<HTMLDivElement>,
  'role'
> {
  value: number;
  max: number;
  /** Shown above the bar and used as its accessible name. */
  label: string;
  /** What a screen reader announces instead of the bare number, e.g. a translated "340 of 1000". */
  valueText?: string;
}

export function Meter({
  value,
  max,
  label,
  valueText,
  className,
  ...rest
}: MeterProps) {
  const labelId = useId();
  const clamped = Math.min(Math.max(value, 0), max);
  const fill = max > 0 ? (clamped / max) * 100 : 0;

  return (
    <div className={cn('flex flex-col gap-1', className)} {...rest}>
      <div className="flex items-baseline justify-between gap-4 text-small">
        <span id={labelId} className="font-heading text-ink-muted">
          {label}
        </span>
        <span aria-hidden="true" className="text-ink tabular-nums">
          {clamped} / {max}
        </span>
      </div>
      <div
        role="meter"
        aria-labelledby={labelId}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={clamped}
        aria-valuetext={valueText}
        className="h-3 border border-frame-lo bg-well p-px shadow-inset"
      >
        <div
          data-testid="meter-fill"
          className="h-full bg-linear-to-b from-frame-hi to-frame motion-safe:transition-[width] motion-safe:duration-600 motion-safe:ease-settle"
          style={{ width: `${fill}%` }}
        />
      </div>
    </div>
  );
}

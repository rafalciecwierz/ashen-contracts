import { useId, type InputHTMLAttributes, type ReactNode } from 'react';
import { cn } from '../utils/cn';

export interface ChoiceProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'type' | 'title'
> {
  /** `radio` for one pick in a group (an origin), `checkbox` for several (traits). */
  type?: 'radio' | 'checkbox';
  /** The choice's name: the input's accessible name. */
  title: ReactNode;
  /** Flavour or effect text, announced as the input's description. */
  description?: ReactNode;
  /** An optional decorative icon beside the title. */
  icon?: ReactNode;
}

// A native input inside a label: the whole card toggles it, and the keyboard and screen reader
// behaviour (arrow keys within a radio group, checked state) come from the browser. The card's
// look follows the input through `has-*` variants.
export function Choice({
  type = 'radio',
  title,
  description,
  icon,
  className,
  id,
  ...rest
}: ChoiceProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const titleId = `${inputId}-title`;
  const descriptionId = `${inputId}-description`;

  return (
    <label
      htmlFor={inputId}
      className={cn(
        'relative flex cursor-pointer gap-4 border border-frame-lo bg-linear-to-b from-surface-raised to-surface p-4 text-ink shadow-panel transition-colors motion-reduce:transition-none',
        'hover:border-frame',
        'has-checked:border-frame-hi has-checked:shadow-[inset_0_0_0_1px_var(--color-frame-hi),0_16px_34px_rgb(0_0_0/0.7)]',
        'has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus',
        'has-disabled:cursor-not-allowed has-disabled:hover:border-frame-lo',
        className,
      )}
    >
      <input
        id={inputId}
        type={type}
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        className="peer sr-only"
        {...rest}
      />
      {icon && (
        <span
          aria-hidden="true"
          className="mt-1 shrink-0 text-frame-hi peer-disabled:text-common"
        >
          {icon}
        </span>
      )}
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span
          id={titleId}
          className="font-heading text-body peer-disabled:text-common"
        >
          {title}
        </span>
        {description && (
          <span
            id={descriptionId}
            className="text-small text-ink-muted peer-disabled:text-common"
          >
            {description}
          </span>
        )}
      </span>
      {/*
        The marker tells the two apart as browsers do: a ring that gets a dot for a radio (one of
        many), a socket that fills for a checkbox. Picking changes its shape, not only its colour.
      */}
      {type === 'radio' ? (
        <span
          data-testid="choice-marker"
          aria-hidden="true"
          className="mt-1.5 grid size-4.5 shrink-0 place-items-center rounded-full border border-frame bg-well peer-checked:border-primary-hi peer-checked:shadow-[0_0_8px_var(--color-primary)] peer-checked:*:bg-primary-hi"
        >
          <span className="size-2 rounded-full" />
        </span>
      ) : (
        <span
          data-testid="choice-marker"
          aria-hidden="true"
          className="mt-2 size-3.5 shrink-0 rotate-45 border border-frame bg-well peer-checked:border-primary-hi peer-checked:bg-primary-hi peer-checked:shadow-[0_0_8px_var(--color-primary)]"
        />
      )}
    </label>
  );
}

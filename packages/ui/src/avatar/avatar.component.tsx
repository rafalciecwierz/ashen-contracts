import { cn } from '../utils/cn';

export interface AvatarProps {
  /** Used for the fallback initial and as the accessible label. */
  name: string;
  /** Image URL. When absent, the first letter of `name` is shown instead. */
  src?: string;
  size?: 'sm' | 'md';
}

const sizeStyles = {
  sm: 'size-8 text-small',
  md: 'size-10 text-body',
};

export function Avatar({ name, src, size = 'md' }: AvatarProps) {
  const initial = (Array.from(name.trim())[0] ?? '?').toUpperCase();

  return (
    <span
      role="img"
      aria-label={name}
      className={cn(
        'inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-surface-raised font-heading text-frame-hi ring-2 ring-frame ring-offset-2 ring-offset-bg',
        sizeStyles[size],
      )}
    >
      {src ? (
        <img src={src} alt="" className="h-full w-full object-cover" />
      ) : (
        initial
      )}
    </span>
  );
}

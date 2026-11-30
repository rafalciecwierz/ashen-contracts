// Fixed, irregular values (not Math.random) so the server and client render the same
// markup; spread so the sparks don't read as a grid.
const EMBERS = Array.from({ length: 36 }, (_, i) => ({
  left: (i * 37.3 + (i % 5) * 11) % 100,
  dx: ((i * 53) % 160) - 80,
  duration: 7 + ((i * 7) % 9),
  delay: -((i * 3.7) % 14),
}));

export function Embers() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 hidden motion-safe:block"
    >
      <div className="absolute inset-x-0 bottom-0 h-[45vh] animate-drift bg-[radial-gradient(ellipse_50%_60%_at_30%_100%,rgb(150_140_140/0.16),transparent_70%),radial-gradient(ellipse_45%_50%_at_75%_100%,rgb(150_140_140/0.12),transparent_70%)]" />
      {EMBERS.map((ember, i) => (
        <i
          key={i}
          className="absolute -bottom-2.5 size-1 animate-rise rounded-full bg-energy-hi opacity-0 shadow-[0_0_8px_2px_var(--color-energy)]"
          style={
            {
              left: `${ember.left}%`,
              '--dx': `${ember.dx}px`,
              animationDuration: `${ember.duration}s`,
              animationDelay: `${ember.delay}s`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}

// The parent must be `relative`; the corners overhang it by 12px.
const corners = [
  'top-[-12px] left-[-12px]',
  'top-[-12px] right-[-12px] -scale-x-100',
  'bottom-[-12px] left-[-12px] -scale-y-100',
  'bottom-[-12px] right-[-12px] -scale-100',
];

export function Spikes() {
  return (
    <>
      {corners.map((position) => (
        <svg
          key={position}
          viewBox="0 0 46 46"
          aria-hidden="true"
          className={`pointer-events-none absolute size-[46px] text-frame-hi drop-shadow-[0_2px_2px_#000] ${position}`}
        >
          <path
            d="M2 44V12L0 0l12 2h32l-8 4H14q-8 0-8 8v22z"
            fill="currentColor"
          />
          <path
            d="M12 30q0-18 18-18"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          />
          <circle cx="12" cy="12" r="3" className="fill-bg" />
        </svg>
      ))}
    </>
  );
}

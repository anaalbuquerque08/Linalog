/** Símbolo que lembra a Steam, desenhado no mesmo traço dos outros ícones. */
export function IconeSteam({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
      <circle cx="12" cy="12" r="10" />
      <circle cx="15.5" cy="9" r="3" />
      <circle cx="8.5" cy="15.5" r="2" />
      <path d="M2.5 13l4.3 1.8M10 14.1l3.2-2.8" />
    </svg>
  );
}

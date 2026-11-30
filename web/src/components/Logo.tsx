// The Q mark: a ring with a vertical stroke centred on the ring's bottom curve,
// half the ring's height long. Draws in the current text colour.
// Keep the proportions in sync with web/public/logo.svg and the app icons.
export function Logo({ size = 48, className = '' }: { size?: number; className?: string }) {
  const stroke = 14; // ring and tail weight, in 100-unit ring height
  return (
    <svg role="img" aria-label="Q" viewBox="0 0 100 120" height={size * 1.2} width={size} className={className} fill="none" stroke="currentColor" strokeWidth={stroke}>
      <circle cx="50" cy="50" r={50 - stroke / 2} />
      <line x1="50" y1="68" x2="50" y2="118" />
    </svg>
  );
}

// Loading version: the stroke travels around the ring. Use for loading and processing states.
// The stroke sweeps wider than the ring, so the box is square with room around it.
export function LogoSpinner({ size = 48, label = 'Loading', className = '' }: { size?: number; label?: string; className?: string }) {
  const stroke = 14;
  return (
    <svg role="img" aria-label={label} viewBox="-20 -20 140 140" height={size} width={size} className={className} fill="none" stroke="currentColor" strokeWidth={stroke}>
      <circle cx="50" cy="50" r={50 - stroke / 2} />
      <line className="q-orbit" x1="50" y1="68" x2="50" y2="118" />
    </svg>
  );
}

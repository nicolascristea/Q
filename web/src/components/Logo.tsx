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
  const slow = typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  return (
    <svg role="img" aria-label={label} viewBox="-20 -20 140 140" height={size} width={size} className={className} fill="none" stroke="currentColor" strokeWidth={stroke}>
      <circle cx="50" cy="50" r={50 - stroke / 2} />
      <line x1="50" y1="68" x2="50" y2="118">
        <animateTransform attributeName="transform" type="rotate" from="0 50 50" to="360 50 50" dur={slow ? '6s' : '1.6s'}
          repeatCount="indefinite" calcMode="spline" keyTimes="0;1" keySplines="0.6 0 0.4 1" />
      </line>
    </svg>
  );
}

// The Q as a letter in running text: the mark at cap height with the logo's long stroke dropping below the baseline,
// so "Add to Q" and "Send to Q" match the logo instead of the font's short-tailed Q. Match `weight` to the text around it.
const QM_STROKE = { light: 7, regular: 10, medium: 13 } as const;
export function QMark({ weight = 'regular', className = '' }: { weight?: keyof typeof QM_STROKE; className?: string }) {
  const w = QM_STROKE[weight];
  return (
    <svg role="img" aria-label="Q" viewBox="0 0 100 150" className={`inline-block h-[1.06em] w-[0.71em] align-[-0.35em] ${className}`}
      fill="none" stroke="currentColor" strokeWidth={w}>
      <circle cx="50" cy="50" r={50 - w / 2} />
      <line x1="50" y1={100 - w * 2} x2="50" y2={150 - w / 2} />
    </svg>
  );
}

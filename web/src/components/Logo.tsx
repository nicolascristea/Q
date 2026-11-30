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

// Pull-to-refresh version: the same box as LogoSpinner, with the stroke turned by hand.
// progress 0..1 sweeps the stroke once around the ring, so a full pull lands it back at the bottom.
export function LogoPull({ size = 48, progress, className = '' }: { size?: number; progress: number; className?: string }) {
  const stroke = 14;
  const turn = Math.max(0, Math.min(1, progress)) * 360;
  return (
    <svg aria-hidden="true" viewBox="-20 -20 140 140" height={size} width={size} className={className} fill="none" stroke="currentColor" strokeWidth={stroke}>
      <circle cx="50" cy="50" r={50 - stroke / 2} />
      <line x1="50" y1="68" x2="50" y2="118" transform={`rotate(${turn} 50 50)`} />
    </svg>
  );
}

// The Q as a letter in running text, drawn with the mark's own proportions (see Logo): the ring at cap height,
// and a stroke half the ring's height, centred on the ring's bottom curve so the two read as a plus.
// Only the stroke weight changes, to sit with the text around it.
const QM_STROKE = { light: 8, regular: 11, medium: 14 } as const;
export function QMark({ weight = 'regular', scale = 1, className = '' }: { weight?: keyof typeof QM_STROKE; scale?: number; className?: string }) {
  const w = QM_STROKE[weight];
  const size = scale === 1 ? undefined : { height: `${0.86 * scale}em`, width: `${0.72 * scale}em`, verticalAlign: `${-0.14 * scale}em` };
  const mid = 100 - w / 2; // centre line of the ring's bottom curve
  return (
    <svg role="img" aria-label="Q" viewBox="0 0 100 120" className={`inline-block h-[0.86em] w-[0.72em] align-[-0.14em] ${className}`} style={size}
      fill="none" stroke="currentColor" strokeWidth={w}>
      <circle cx="50" cy="50" r={50 - w / 2} />
      <line x1="50" y1={mid - 25} x2="50" y2={mid + 25} />
    </svg>
  );
}

// The Q mark: a ring with a vertical stroke that starts 70% of the way down the ring
// and runs below it by half the ring's height. Draws in the current text colour.
// Keep the proportions in sync with web/public/logo.svg and the app icons.
export function Logo({ size = 48, className = '' }: { size?: number; className?: string }) {
  const stroke = 14; // ring and tail weight, in 100-unit ring height
  return (
    <svg role="img" aria-label="Q" viewBox="0 0 100 120" height={size * 1.2} width={size} className={className} fill="none" stroke="currentColor" strokeWidth={stroke}>
      <circle cx="50" cy="50" r={50 - stroke / 2} />
      <line x1="50" y1="70" x2="50" y2="120" />
    </svg>
  );
}

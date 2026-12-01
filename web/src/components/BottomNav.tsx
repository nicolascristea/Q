import { useEffect, useRef } from 'react';

// Add and Search at the foot of the screen: two light circles joined by a fluid neck.
// Tapping Search grows it into one full-width bar: × on the left clears (or closes when empty), → on the right searches.
// Tapping + hands its position up, so the Add sheet can swell out of it.

const plus = <svg width="28" height="28" viewBox="0 0 28 28" fill="none" aria-hidden="true"><path d="M14 5v18M5 14h18" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" /></svg>;
const glass = <svg width="26" height="26" viewBox="0 0 26 26" fill="none" aria-hidden="true"><circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2.4" /><path d="M16.5 16.5L22 22" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" /></svg>;
const cross = <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></svg>;
const arrow = <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>;

// The two circles and the bar between them, blurred together and sharpened again, read as one liquid shape.
const W = 200, H = 76, R = 34, ADD = 38, FIND = 162;

export function BottomNav({ searching, query, onQuery, onSearchOpen, onSearch, onClose, onAdd }: {
  searching: boolean; query: string; onQuery: (q: string) => void; onSearchOpen: () => void;
  onSearch: () => void; onClose: () => void; onAdd: (at: { x: number; y: number }) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => { if (searching) input.current?.focus(); }, [searching]);
  const addAt = (e: React.MouseEvent) => { const r = (e.currentTarget as HTMLElement).getBoundingClientRect(); onAdd({ x: r.left + r.width / 2, y: r.top + r.height / 2 }); };
  const round = 'flex items-center justify-center rounded-full text-[var(--ground)] transition-transform duration-200 active:scale-95';
  const shadow = 'drop-shadow-[0_10px_18px_rgba(0,0,0,.4)]';
  return (
    <nav aria-label="Add and search" className="bottom-nav fixed inset-x-0 bottom-0 z-30 px-lg pt-xl pb-[max(env(safe-area-inset-bottom),20px)]">
      {searching ? (
        <form role="search" onSubmit={(e) => { e.preventDefault(); onSearch(); }}
          className={`search-grow mx-auto flex h-16 w-full max-w-[560px] items-center gap-xs rounded-full bg-[var(--fg)] p-[6px] ${shadow}`}>
          <button type="button" onClick={() => (query ? (onQuery(''), input.current?.focus()) : onClose())} aria-label={query ? 'Clear search' : 'Close search'}
            className={`${round} h-[52px] w-[52px]`}>{cross}</button>
          <input ref={input} value={query} onChange={(e) => onQuery(e.target.value)} aria-label="Search" placeholder="Search your Qs" enterKeyHint="search"
            className="h-full min-w-0 flex-1 bg-transparent px-xs text-[var(--ground)] outline-none placeholder:text-[var(--ground)] placeholder:opacity-60" />
          <button type="submit" aria-label="Search" className={`${round} h-[52px] w-[52px] bg-[var(--ground)] !text-[var(--fg)]`}>{arrow}</button>
        </form>
      ) : (
        <div className={`relative mx-auto ${shadow}`} style={{ width: W, height: H }}>
          <svg width={W} height={H} className="absolute inset-0" aria-hidden="true">
            <defs>
              <filter id="nav-goo"><feGaussianBlur in="SourceGraphic" stdDeviation="7" result="b" />
                <feColorMatrix in="b" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -9" /></filter>
            </defs>
            <g filter="url(#nav-goo)" style={{ fill: 'var(--fg)' }}>
              <circle cx={ADD} cy={H / 2} r={R} /><circle cx={FIND} cy={H / 2} r={R} />
              <rect x={ADD} y={H / 2 - 9} width={FIND - ADD} height={18} />
            </g>
          </svg>
          <button onClick={addAt} aria-label="Add" className={`${round} absolute`}
            style={{ left: ADD - R + 4, top: H / 2 - R + 4, width: R * 2 - 8, height: R * 2 - 8 }}>{plus}</button>
          <button onClick={onSearchOpen} aria-label="Search" className={`${round} absolute`}
            style={{ left: FIND - R + 4, top: H / 2 - R + 4, width: R * 2 - 8, height: R * 2 - 8 }}>{glass}</button>
        </div>
      )}
    </nav>
  );
}


const iconBtn = 'flex h-10 w-10 items-center justify-center rounded-full transition-colors duration-200 hover:bg-[var(--panel)]';

export function HelpButton({ onClick, current }: { onClick: () => void; current: boolean }) {
  return (
    <button onClick={onClick} aria-label="Help" aria-current={current ? 'page' : undefined} title="Help" className={iconBtn}>
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden="true" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10" />
        <path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 2.5-3 4.5" />
        <circle cx="12" cy="17.6" r="0.4" fill="currentColor" />
      </svg>
    </button>
  );
}

// Groups: two people, for sharing with the people you know.
export function GroupsButton({ onClick, current }: { onClick: () => void; current: boolean }) {
  return (
    <button onClick={onClick} aria-label="Shared Qs" aria-current={current ? 'page' : undefined} title="Shared Qs" className={iconBtn}>
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden="true" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="9" cy="8" r="3.5" />
        <path d="M2.5 20c0-3.6 2.9-6.5 6.5-6.5s6.5 2.9 6.5 6.5" />
        <path d="M15.5 4.7a3.5 3.5 0 0 1 0 6.6" />
        <path d="M17.5 13.9c2.3.9 4 3.2 4 6.1" />
      </svg>
    </button>
  );
}

export function initials(first: string | null | undefined, last: string | null | undefined, fallback: string): string {
  const f = (first ?? '').trim(), l = (last ?? '').trim();
  if (f) return (f[0] + (l[0] ?? '')).toUpperCase();
  return (fallback.trim()[0] ?? '?').toUpperCase();
}

// Initials in a circle; tap for the full-screen Account page (sign out lives there).
export function Avatar({ text, name, onProfile }: { text: string; name: string; onProfile: () => void }) {
  return (
    <button onClick={onProfile} aria-label={`Account: ${name}`}
      className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--fg)] text-sm font-medium tracking-[0.02em] text-[var(--ground)]">{text}</button>
  );
}

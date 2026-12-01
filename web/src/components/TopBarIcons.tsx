import { Popover } from './Popover';

const iconBtn = 'flex h-10 w-10 items-center justify-center rounded-full transition-colors duration-200 hover:bg-[var(--panel)]';

export function AddButton({ onClick, current }: { onClick: () => void; current: boolean }) {
  return (
    <button onClick={onClick} aria-label="Add" aria-current={current ? 'page' : undefined} title="Add" className={iconBtn}>
      <svg width="28" height="28" viewBox="0 0 28 28" fill="none" aria-hidden="true">
        <circle cx="14" cy="14" r="12.5" stroke="currentColor" strokeWidth="1.75" />
        <path d="M14 8.5v11M8.5 14h11" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
      </svg>
    </button>
  );
}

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
    <button onClick={onClick} aria-label="Groups" aria-current={current ? 'page' : undefined} title="Groups" className={iconBtn}>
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

// Initials in a circle; tap for who you are, your profile and sign out.
export function Avatar({ text, name, email, onProfile, onSignOut }: {
  text: string; name: string; email: string; onProfile: () => void; onSignOut: () => void;
}) {
  return (
    <Popover label="Account" align="right" trigger={(open, toggle) => (
      <button onClick={toggle} aria-expanded={open} aria-haspopup="true" aria-label={`Account: ${name}`}
        className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--fg)] text-sm font-medium tracking-[0.02em] text-[var(--ground)]">
        {text}
      </button>
    )}>
      {(close) => (
        <>
          <div className="flex flex-col pb-xs">
            <span className="font-medium">{name}</span>
            <span className="text-sm break-all text-[var(--fg-2)]">{email}</span>
          </div>
          <hr className="border-[var(--fg-2)] opacity-40" />
          <button onClick={() => { close(); onProfile(); }} className="rounded-sm px-sm py-xs text-left hover:bg-[var(--panel)]">Profile</button>
          <button onClick={() => { close(); onSignOut(); }} className="rounded-sm px-sm py-xs text-left hover:bg-[var(--panel)]">Sign out</button>
        </>
      )}
    </Popover>
  );
}

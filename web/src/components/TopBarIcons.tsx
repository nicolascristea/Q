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

export function SettingsButton({ onClick, current }: { onClick: () => void; current: boolean }) {
  return (
    <button onClick={onClick} aria-label="Settings" aria-current={current ? 'page' : undefined} title="Settings" className={iconBtn}>
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden="true" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="3" />
        <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
      </svg>
    </button>
  );
}

export function initials(first: string | null | undefined, last: string | null | undefined, fallback: string): string {
  const f = (first ?? '').trim(), l = (last ?? '').trim();
  if (f) return (f[0] + (l[0] ?? '')).toUpperCase();
  return (fallback.trim()[0] ?? '?').toUpperCase();
}

// Initials in a circle; tap for who you are, settings and sign out.
export function Avatar({ text, name, email, onSettings, onSignOut }: {
  text: string; name: string; email: string; onSettings: () => void; onSignOut: () => void;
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
          <button onClick={() => { close(); onSettings(); }} className="rounded-sm px-sm py-xs text-left hover:bg-[var(--panel)]">Settings</button>
          <button onClick={() => { close(); onSignOut(); }} className="rounded-sm px-sm py-xs text-left hover:bg-[var(--panel)]">Sign out</button>
        </>
      )}
    </Popover>
  );
}

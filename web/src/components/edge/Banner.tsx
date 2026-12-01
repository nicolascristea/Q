import type { ReactNode } from 'react';

// Proposal: one quiet line about the state of the app (offline, a new version, a change to a shared Q).
// It sits in the page flow under the filters, in the panel colour, so it never covers a card.
// An action is accent text on the right, like every other in-row action.
const ICONS = {
  offline: <><path d="M3 3l18 18" /><path d="M8.5 8.6A5.5 5.5 0 0 0 6.6 12 4 4 0 0 0 7 20h10.5M20.6 17.6A4 4 0 0 0 18 11h-.3A6 6 0 0 0 10.8 6.1" /></>,
  update: <><path d="M20 11a8 8 0 1 0-2.3 5.7" /><path d="M20 4v7h-7" /></>,
  people: <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5" /><circle cx="17" cy="9" r="2.5" /><path d="M17 14.5c2.3 0 4 1.5 4.6 4" /></>,
  clock: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></>,
  pin: <><path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z" /><circle cx="12" cy="10" r="2.3" /></>,
  lock: <><rect x="5" y="10.5" width="14" height="10" rx="2.5" /><path d="M8.5 10.5V7.5a3.5 3.5 0 0 1 7 0v3" /></>,
} as const;

export function Icon({ name, size = 20 }: { name: keyof typeof ICONS; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
      {ICONS[name]}
    </svg>
  );
}

export function Banner({ icon, children, action, onAction, onDismiss, role = 'status' }: {
  icon: keyof typeof ICONS; children: ReactNode; action?: string; onAction?: () => void; onDismiss?: () => void; role?: 'status' | 'alert';
}) {
  return (
    <div role={role} className="flex items-start gap-md rounded-[20px] bg-[var(--panel)] px-lg py-md shadow-inset-subtle">
      <span className="pt-[2px] text-[var(--label)]"><Icon name={icon} /></span>
      <div className="min-w-0 flex-1 text-sm leading-relaxed">{children}</div>
      {action && <button onClick={onAction} className="shrink-0 text-sm font-medium text-[var(--label)]">{action}</button>}
      {onDismiss && (
        <button onClick={onDismiss} aria-label="Dismiss" className="-m-xs shrink-0 p-xs text-[var(--fg-2)]">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></svg>
        </button>
      )}
    </div>
  );
}

import type { ReactNode } from 'react';

// Proposal: a short-lived note that floats just above the Add/Search shape after something you can take back
// (Mark done, Skip, Delete, Leave). It inverts the page colours, like the nav, and carries at most one action.
// It sits in a polite live region and stays for 6 seconds, or until the next one replaces it.
export function Toast({ children, action, onAction, above = 112 }: {
  children: ReactNode; action?: string; onAction?: () => void; above?: number;
}) {
  return (
    <div role="status" className="toast pointer-events-none fixed inset-x-0 z-30 flex justify-center px-lg" style={{ bottom: above }}>
      <div className="pointer-events-auto flex w-full max-w-[440px] items-center gap-md rounded-full bg-[var(--fg)] py-[6px] pr-[6px] pl-lg text-[var(--ground)] shadow-[0_12px_28px_rgba(0,0,0,.38)]">
        <span className="min-w-0 flex-1 truncate text-base">{children}</span>
        {action && (
          <button onClick={onAction} className="h-11 shrink-0 rounded-full bg-[var(--ground)] px-lg text-sm font-medium text-[var(--fg)]">{action}</button>
        )}
      </div>
    </div>
  );
}

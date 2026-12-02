import type { ReactNode } from 'react';

// Proposal: a choice that needs more than "tap again" (it touches other people, or can't be undone) rises from
// the bottom as a short sheet in the menu colour, like the menus that hang off the filter pills.
// The safe choice is always last and always there, so a thumb at the bottom of the screen backs out.
export function ConfirmSheet({ title, children, actions }: {
  title: ReactNode; children?: ReactNode;
  actions: { label: string; kind?: 'primary' | 'secondary' | 'quiet'; onClick?: () => void; disabled?: boolean }[];
}) {
  const cls = {
    primary: 'bg-[var(--fg)] text-[var(--ground)]',
    secondary: 'ring-1 ring-[color-mix(in_srgb,var(--fg-2)_50%,transparent)]',
    quiet: 'text-[var(--fg-2)]',
  };
  return (
    <div className="fixed inset-0 z-40">
      <div className="absolute inset-0 bg-black/45" aria-hidden="true" />
      <div role="alertdialog" aria-modal="true" aria-label={typeof title === 'string' ? title : undefined}
        className="absolute inset-x-0 bottom-0 mx-auto flex max-w-[560px] flex-col gap-lg rounded-t-[32px] bg-[color-mix(in_srgb,var(--ground)_80%,black)] px-lg pt-md pb-[max(env(safe-area-inset-bottom),28px)] shadow-[0_-18px_40px_rgba(0,0,0,.35)]">
        <span className="mx-auto h-[5px] w-10 rounded-full bg-[var(--fg)] opacity-25" aria-hidden="true" />
        <h2 className="text-[28px] leading-tight font-light tracking-[-0.5px]">{title}</h2>
        {children && <div className="flex flex-col gap-md leading-relaxed text-[var(--fg-2)]">{children}</div>}
        <div className="flex flex-col gap-sm pt-xs">
          {actions.map((a) => (
            <button key={a.label} onClick={a.onClick} disabled={a.disabled} className={`flex h-14 w-full items-center justify-center rounded-full text-lg font-medium transition-opacity disabled:opacity-40 ${cls[a.kind ?? 'secondary']}`}>{a.label}</button>
          ))}
        </div>
      </div>
    </div>
  );
}

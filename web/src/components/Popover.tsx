import { useEffect, useRef, useState, type ReactNode } from 'react';

const panel = 'absolute z-10 mt-xs flex min-w-[220px] max-h-[60vh] overflow-y-auto flex-col gap-xs rounded-sm bg-[var(--ground)] p-md shadow-[10px_10px_30px_0px_rgba(0,0,0,0.25)] ring-1 ring-[var(--fg-2)]';

// A trigger with a panel under it. Closes on outside tap or Escape.
export function Popover({ trigger, label, align = 'left', children }: {
  trigger: (open: boolean, toggle: () => void) => ReactNode; label: string; align?: 'left' | 'right';
  children: (close: () => void) => ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', esc); };
  }, [open]);
  return (
    <span ref={box} className="relative inline-block">
      {trigger(open, () => setOpen(!open))}
      {open && (
        <div role="group" aria-label={label} className={`${panel} ${align === 'right' ? 'right-0' : 'left-0'}`}>
          {children(() => setOpen(false))}
        </div>
      )}
    </span>
  );
}

export function Check({ checked, onChange, children }: { checked: boolean; onChange: () => void; children: ReactNode }) {
  return (
    <label className="flex cursor-pointer items-center gap-sm py-[2px] text-base">
      <input type="checkbox" checked={checked} onChange={onChange} className="h-4 w-4 shrink-0 accent-[var(--fg)]" />
      <span className="flex-1">{children}</span>
    </label>
  );
}

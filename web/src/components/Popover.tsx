import { useEffect, useRef, useState, type ReactNode } from 'react';

// eslint-disable-next-line
export const panel = 'absolute z-10 mt-xs flex min-w-[220px] max-h-[60vh] overflow-y-auto flex-col gap-xs rounded-sm bg-[var(--ground)] p-md shadow-[10px_10px_30px_0px_rgba(0,0,0,0.25)] ring-1 ring-[var(--fg-2)]';

// A trigger with a panel under it. Closes on outside tap or Escape.
// openOnMount: opens straight away, for a menu that follows on from another choice.
export function Popover({ trigger, label, align = 'left', openOnMount = false, children }: {
  trigger: (open: boolean, toggle: () => void) => ReactNode; label: string; align?: 'left' | 'right'; openOnMount?: boolean;
  children: (close: () => void) => ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLSpanElement>(null);
  // After mount, so the menu can find the row it hangs from.
  useEffect(() => { if (openOnMount) setOpen(true); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!open) return;
    // A tap on the screen is handled by the screen itself (on click), so the tap can't fall through to a card behind it.
    const close = (e: Event) => { const t = e.target as HTMLElement; if (!box.current?.contains(t) && !t.closest?.('[data-scrim]')) setOpen(false); };
    // Escape closes just the menu, not the sheet it sits in.
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); setOpen(false); } };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', esc, true);
    return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', esc, true); };
  }, [open]);
  // The open menu hangs off its row: the pill (or the Showing row) loses its bottom corners and the menu
  // continues it, full width, square at the top and rounded at the bottom.
  const anchor = box.current?.closest('.seg, .menu-row') as HTMLElement | null | undefined;
  useEffect(() => {
    if (!anchor) return;
    if (open) anchor.dataset.open = ''; else delete anchor.dataset.open;
    return () => { delete anchor.dataset.open; };
  }, [open, anchor]);
  const cls = anchor
    ? 'menu-panel absolute inset-x-0 top-full z-20 flex max-h-[60vh] flex-col overflow-y-auto rounded-b-[22px] p-sm'
    : `absolute z-20 top-full mt-[6px] flex min-w-[240px] max-h-[60vh] flex-col overflow-y-auto rounded-[22px] bg-[color-mix(in_srgb,var(--ground)_82%,black)] p-sm shadow-[0_16px_36px_rgba(0,0,0,0.35)] ${align === 'right' ? 'right-0' : 'left-0'}`;
  return (
    <span ref={box} className={anchor ? '' : 'relative inline-block'}>
      {trigger(open, () => setOpen(!open))}
      {/* A light screen over the page while a menu is open: tap it to close the menu without opening what's underneath. */}
      {open && <div data-scrim aria-hidden="true" onClick={() => setOpen(false)}
        className="fixed inset-0 z-20 bg-[color-mix(in_srgb,var(--ground)_45%,transparent)]" />}
      {open && (
        <div role="group" aria-label={label} className={cls}>
          {children(() => setOpen(false))}
        </div>
      )}
    </span>
  );
}

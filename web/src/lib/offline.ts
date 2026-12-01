import type { PileResponse } from './api';

// Offline: the last list each tab loaded, so no signal still shows your Q (with how old it is),
// and links added offline, which wait on this phone and go when it's back online.
// localStorage only; a private window or a full store just means nothing is kept.
const PILE = (tab: string) => `q.pile.${tab}`;
const OUTBOX = 'q.outbox';

export function keepPile(tab: string, data: PileResponse) {
  try { localStorage.setItem(PILE(tab), JSON.stringify({ at: Date.now(), data })); } catch { /* full or private */ }
}
export function keptPile(tab: string): { at: number; data: PileResponse } | null {
  try { return JSON.parse(localStorage.getItem(PILE(tab)) ?? 'null'); } catch { return null; }
}

export type Waiting = { link: string; note: string; at: number };
export function outbox(): Waiting[] {
  try { return JSON.parse(localStorage.getItem(OUTBOX) ?? '[]'); } catch { return []; }
}
function setOutbox(list: Waiting[]) {
  try { localStorage.setItem(OUTBOX, JSON.stringify(list)); } catch { /* full or private */ }
  window.dispatchEvent(new Event('q:outbox'));
}
export const hold = (w: Waiting) => setOutbox([...outbox(), w]);

// Sends what's waiting, oldest first, and keeps whatever still fails. Returns how many went.
let flushing = false;
export async function flush(send: (w: Waiting) => Promise<unknown>): Promise<number> {
  if (flushing || !navigator.onLine) return 0;
  flushing = true;
  let sent = 0;
  try {
    for (const w of outbox()) {
      try { await send(w); sent++; setOutbox(outbox().filter((x) => x.at !== w.at)); } catch { break; }
    }
  } finally { flushing = false; }
  return sent;
}

export function ago(at: number) {
  const d = new Date(at);
  const today = new Date().toDateString() === d.toDateString();
  return today ? d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : d.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
}

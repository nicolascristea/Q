import { useEffect, useRef, useState, type ReactNode } from 'react';
import { LogoPull, LogoSpinner } from './Logo';

// Pull down from the top of the page on a phone to reload. The Q's stroke turns as you pull;
// let go past the line and it spins while onRefresh runs. Touch only, so mouse and trackpad are untouched.
const TRIGGER = 70; // px of (damped) pull needed to refresh
const MAX = 110; // furthest the page can be pulled
const HOLD = 56; // where the page rests while refreshing
const MIN_SPIN = 600; // ms, so a fast reload doesn't just flicker

// Something scrolled inside the touch (a dialog, the tab row, a long menu) gets the gesture, not the page.
function insideScroller(el: EventTarget | null) {
  for (let n = el as HTMLElement | null; n && n !== document.body; n = n.parentElement) {
    if (n.tagName === 'DIALOG' || n.scrollTop > 0) return true;
  }
  return false;
}

export function PullToRefresh({ onRefresh, enabled = true, children }: { onRefresh: () => Promise<unknown>; enabled?: boolean; children: ReactNode }) {
  const [pull, setPull] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const live = useRef({ pull: 0, refreshing: false });
  const refresh = useRef(onRefresh);
  refresh.current = onRefresh;

  useEffect(() => {
    if (!enabled) return;
    let start: { x: number; y: number } | null = null;
    let pulling = false;
    const set = (v: number) => { live.current.pull = v; setPull(v); };

    const down = (e: TouchEvent) => {
      if (live.current.refreshing || e.touches.length !== 1 || window.scrollY > 0 || insideScroller(e.target)) { start = null; return; }
      start = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      pulling = false;
    };
    const move = (e: TouchEvent) => {
      if (!start) return;
      const dx = e.touches[0].clientX - start.x;
      const dy = e.touches[0].clientY - start.y;
      if (!pulling) {
        // Wait for a clear downward drag; sideways or upward means it's a scroll or swipe.
        if (Math.abs(dx) > Math.abs(dy) || dy < 0) { if (Math.abs(dx) > 8 || dy < -8) start = null; return; }
        if (dy < 8 || window.scrollY > 0) return;
        pulling = true;
        setDragging(true);
      }
      if (e.cancelable) e.preventDefault(); // stop the browser's own bounce or reload
      // Damped, so the page follows the finger less the further it goes.
      set(Math.min(MAX, Math.max(0, (dy - 8) * 0.5)));
    };
    const up = async () => {
      if (!pulling) { start = null; return; }
      start = null;
      pulling = false;
      setDragging(false);
      if (live.current.pull < TRIGGER) { set(0); return; }
      live.current.refreshing = true;
      setRefreshing(true);
      set(HOLD);
      navigator.vibrate?.(10);
      const t = Date.now();
      try { await refresh.current(); } catch { /* the page shows its own error */ }
      await new Promise((r) => setTimeout(r, Math.max(0, MIN_SPIN - (Date.now() - t))));
      live.current.refreshing = false;
      setRefreshing(false);
      set(0);
    };

    window.addEventListener('touchstart', down, { passive: true });
    window.addEventListener('touchmove', move, { passive: false });
    window.addEventListener('touchend', up);
    window.addEventListener('touchcancel', up);
    return () => {
      window.removeEventListener('touchstart', down);
      window.removeEventListener('touchmove', move);
      window.removeEventListener('touchend', up);
      window.removeEventListener('touchcancel', up);
      if (!live.current.refreshing) set(0);
      setDragging(false);
    };
  }, [enabled]);

  const progress = Math.min(1, pull / TRIGGER);
  const ease = dragging ? 'none' : 'transform 300ms cubic-bezier(0.2, 0.8, 0.2, 1), opacity 300ms ease';
  return (
    <>
      <div aria-hidden={!refreshing} className="pointer-events-none fixed inset-x-0 top-0 z-10 flex justify-center"
        style={{ transform: `translateY(${pull - 48}px)`, opacity: refreshing ? 1 : pull > 4 ? Math.max(0.35, progress) : 0, transition: ease }}>
        {refreshing
          ? <LogoSpinner size={44} label="Refreshing" />
          : <LogoPull size={44} progress={progress} className={progress >= 1 ? '' : 'opacity-70'} />}
      </div>
      <div style={{ transform: pull ? `translateY(${pull}px)` : undefined, transition: ease }}>{children}</div>
    </>
  );
}

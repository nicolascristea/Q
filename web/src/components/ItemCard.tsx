import type { Item } from '../lib/api';
import { Pattern } from './Pattern';
import { CropImage } from './CropImage';
import { shortDate, when } from '../lib/when';

// "Petaluma, CA" from a full address.
export function shortPlace(item: Item): string | null {
  return item.address?.split(',').slice(-2).join(',').trim() || null;
}

// Cards stay lean: status (where it matters), title, location, and who it's shared with.
// Everything else (category, creator, tags, price) lives in the detail view.
export function ItemCard({ item, onOpen }: { item: Item; onOpen: () => void }) {
  // Show who else shared it; on your own shared items, just say where it went.
  const shared = item.shares?.find((s) => !s.mine);
  const mineIn = !shared ? item.shares?.find((s) => s.mine) : undefined;
  const place = shortPlace(item);
  return (
    <article className={`flex flex-col overflow-hidden rounded-sm bg-[var(--panel)] shadow-inset-subtle transition-opacity duration-200 ${item.status === 'done' ? 'opacity-60' : ''}`}>
      <button onClick={onOpen} className="text-left" aria-label={`Open ${item.title}`}>
        <div className="relative">
          {item.image_url ? (
            <CropImage src={item.image_url} className="w-full" />
          ) : (
            <Pattern tab={item.tab} kind={item.kind} title={item.title} className="aspect-[2/1] w-full" />
          )}
          {shared && <OnImage>Shared by {shared.by} in {shared.group}</OnImage>}
          {mineIn && <OnImage>Shared with {mineIn.group}</OnImage>}
        </div>
        <div className="flex flex-col gap-xs p-md">
          <Status item={item} />
          <h3 className={`text-lg leading-6 font-medium ${item.status === 'done' ? 'line-through decoration-1' : ''}`}>{item.title}</h3>
          {place && <p className="text-sm text-[var(--fg-2)]">{place}</p>}
        </div>
      </button>
    </article>
  );
}

// Who shared it, pinned top left on the picture. A dark frosted pill so it reads over any photo or pattern.
export function OnImage({ children, big = false }: { children: React.ReactNode; big?: boolean }) {
  return (
    <span className={`absolute flex items-center gap-xs rounded-full bg-black/60 font-medium text-white backdrop-blur-sm ${big ? 'top-[16px] left-md max-w-[calc(100%-90px)] px-md py-sm text-sm' : 'top-sm left-sm max-w-[calc(100%-16px)] px-sm py-[3px] text-xs'}`}>
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="shrink-0" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5" /><circle cx="17" cy="9" r="2.5" /><path d="M17 14.5c2.3 0 4 1.5 4.6 4" /></svg>
      <span className="truncate">{children}</span>
    </span>
  );
}

// Only where it matters: Done, an event's date, or when a deal ends.
export function Status({ item }: { item: Item }) {
  if (item.status === 'done') return <span className="self-start rounded-sm px-sm py-[2px] text-xs font-medium ring-1 ring-[var(--fg-2)] text-[var(--fg-2)]">Done</span>;
  if (item.kind === 'event') return <WhenBadge item={item} />;
  if (item.expires_at) return <span className="self-start rounded-sm px-sm py-[2px] text-xs font-medium ring-1 ring-[var(--fg-2)] text-[var(--fg-2)]">Ends {shortDate(item.expires_at)}</span>;
  return null;
}

// "Coming up · Dec 9" or "Past · Nov 8" on dated events.
export function WhenBadge({ item }: { item: Item }) {
  const w = when(item);
  if (!w) return null;
  return (
    <span className={`self-start rounded-sm px-sm py-[2px] text-xs font-medium ${w === 'upcoming' ? 'bg-[var(--label)] text-[var(--ground)]' : 'ring-1 ring-[var(--fg-2)] text-[var(--fg-2)]'}`}>
      {w === 'upcoming' ? 'Coming up' : 'Past'} · {shortDate(item.expires_at!)}
    </span>
  );
}

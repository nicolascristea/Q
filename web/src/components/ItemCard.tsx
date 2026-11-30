import type { Item } from '../lib/api';
import { CropImage } from './CropImage';

export function meta(item: Item): string {
  const parts = [item.creator, item.year, item.price_text, item.address?.split(',').slice(-2).join(',').trim()];
  if (item.expires_at) parts.push(`ends ${new Date(item.expires_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`);
  return parts.filter(Boolean).join(' · ');
}

// Cards only open and filter; Done and Skip live in the detail view.
export function ItemCard({ item, onOpen, onTag }: {
  item: Item; onOpen: () => void; onTag: (tag: string) => void;
}) {
  // Show who else shared it; on your own shared items, just say where it went.
  const shared = item.shares?.find((s) => !s.mine);
  const mineIn = !shared ? item.shares?.find((s) => s.mine) : undefined;
  return (
    <article className={`flex flex-col overflow-hidden rounded-sm bg-[var(--panel)] shadow-inset-subtle transition-opacity duration-200 ${item.status === 'done' ? 'opacity-60' : ''}`}>
      <button onClick={onOpen} className="text-left" aria-label={`Open ${item.title}`}>
        {item.image_url ? (
          <CropImage src={item.image_url} className="w-full" />
        ) : (
          <div className="flex aspect-[2/1] w-full items-end bg-[var(--panel)] p-md text-[48px] leading-none font-black tracking-[-2px] text-[var(--fg-2)] opacity-40" aria-hidden="true">{item.title.slice(0, 1)}</div>
        )}
        <div className="flex flex-col gap-xs p-md">
          <span className="text-xs tracking-[0.1em] uppercase text-[var(--label)]">{item.kind}{item.intent ? ` · ${item.intent}` : ''}</span>
          <h3 className={`text-lg leading-6 font-medium ${item.status === 'done' ? 'line-through decoration-1' : ''}`}>{item.title}</h3>
          {meta(item) && <p className="text-sm leading-4 text-[var(--fg-2)]">{meta(item)}</p>}
          {shared && <p className="text-sm text-[var(--fg-2)]">Shared by {shared.by} in {shared.group}</p>}
          {mineIn && <p className="text-sm text-[var(--fg-2)]">Shared with {mineIn.group}</p>}
        </div>
      </button>
      {item.tags.length > 0 && (
        <ul className="flex flex-wrap gap-xs px-md pb-md">
          {item.tags.map((t) => (
            <li key={t}><button onClick={() => onTag(t)} className="rounded-sm bg-[var(--panel)] px-sm py-[2px] text-xs ring-1 ring-[var(--fg-2)] hover:bg-[var(--fg)] hover:text-[var(--ground)]">{t}</button></li>
          ))}
        </ul>
      )}
    </article>
  );
}

import { useMemo } from 'react';
import type { Item } from '../lib/api';
import { loadServices, mediaLinks } from '../lib/services';

// Watch / Listen / Read: where to find this item, from the services chosen in Profile.
export function MediaLinks({ item }: { item: Item }) {
  const section = useMemo(() => mediaLinks(item, loadServices()), [item]);
  if (!section || section.links.length === 0) return null;
  return (
    <section aria-label={section.title} className="flex flex-col gap-sm">
      <h3 className="text-xs tracking-[0.1em] uppercase text-[var(--label)]">{section.title}</h3>
      <ul className="flex flex-wrap gap-sm">
        {section.links.map((l) => (
          <li key={l.label}>
            <a href={l.href} target="_blank" rel="noreferrer"
              className="flex h-10 items-center rounded-full px-lg text-sm ring-1 ring-[var(--label)] transition-colors duration-200 hover:bg-[var(--panel)]">{l.label}</a>
          </li>
        ))}
      </ul>
    </section>
  );
}

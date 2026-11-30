import type { Item } from '../lib/api';
import { dayOf, upcomingByMonth } from '../lib/when';

// Upcoming events only, as an agenda: month headings, then one row per event with its date.
export function EventCalendar({ items, onOpen }: { items: Item[]; onOpen: (id: string) => void }) {
  const months = upcomingByMonth(items);
  const undated = items.filter((i) => !i.expires_at).length;
  if (months.length === 0) {
    return <p className="text-lg text-[var(--fg-2)]">Nothing coming up.{undated ? ` ${undated} ${undated === 1 ? 'event has' : 'events have'} no date yet.` : ''}</p>;
  }
  return (
    <div className="flex flex-col gap-xl">
      {months.map((m) => (
        <section key={m.month} className="flex flex-col gap-sm">
          <h2 className="text-[32px] font-light tracking-[-1px] tablet:text-[38px]">{m.month}</h2>
          <ul className="flex flex-col gap-sm">
            {m.items.map((i) => {
              const d = dayOf(i.expires_at!);
              return (
                <li key={i.id}>
                  <button onClick={() => onOpen(i.id)}
                    className="flex w-full items-center gap-md rounded-sm bg-[var(--panel)] p-md text-left shadow-inset-subtle transition-colors duration-200 hover:ring-1 hover:ring-[var(--fg-2)]">
                    <span className="flex w-12 shrink-0 flex-col items-center leading-none">
                      <span className="text-xs tracking-[0.1em] uppercase text-[var(--label)]">{d.toLocaleDateString(undefined, { weekday: 'short' })}</span>
                      <span className="text-[32px] font-light tracking-[-1px]">{d.getDate()}</span>
                    </span>
                    <span className="flex min-w-0 flex-col gap-[2px]">
                      <span className={`text-lg leading-6 font-medium ${i.status === 'done' ? 'line-through decoration-1' : ''}`}>{i.title}</span>
                      {(i.address || i.price_text) && (
                        <span className="truncate text-sm text-[var(--fg-2)]">{[i.address?.split(',')[0], i.price_text].filter(Boolean).join(' · ')}</span>
                      )}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      {undated > 0 && <p className="text-sm text-[var(--fg-2)]">{undated} {undated === 1 ? 'event has' : 'events have'} no date, so {undated === 1 ? 'it isn’t' : 'they aren’t'} on the calendar. Switch to List to see {undated === 1 ? 'it' : 'them'}.</p>}
    </div>
  );
}

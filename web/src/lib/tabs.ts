// Keep the ids in sync with supabase/functions/q-api/tabs.ts.
// `one` and `many` name what's in the tab the way Q talks about it: books to read, places to visit.
// Anything without a type is just a thing.
export const TABS = [
  { id: 'places', label: 'Places', one: 'place to visit', many: 'places to visit' },
  { id: 'events', label: 'Events', one: 'event to attend', many: 'events to attend' },
  { id: 'film', label: 'Film & TV', one: 'movie or show to watch', many: 'movies and shows to watch' },
  { id: 'music', label: 'Music', one: 'thing to listen to', many: 'things to listen to' },
  { id: 'books', label: 'Books', one: 'book to read', many: 'books to read' },
  { id: 'travel', label: 'Travel', one: 'trip to take', many: 'trips to take' },
  { id: 'food', label: 'Food', one: 'recipe to make', many: 'recipes to make' },
  { id: 'design', label: 'Art & Design', one: 'piece of art or design to see', many: 'art and design to see' },
  { id: 'products', label: 'Products', one: 'product to check out', many: 'products to check out' },
  { id: 'style', label: 'Style', one: 'look to try', many: 'looks to try' },
  { id: 'apps', label: 'Apps', one: 'app to try', many: 'apps to try' },
  { id: 'tips', label: 'Tips', one: 'tip to try', many: 'tips to try' },
  { id: 'articles', label: 'Articles', one: 'article to read', many: 'articles to read' },
] as const;
export type TabId = (typeof TABS)[number]['id'];

// The tabs in someone's own order: the ids they saved first, then any tab they haven't placed yet (new ones) in the default order.
export function orderTabs(saved?: readonly string[] | null): (typeof TABS)[number][] {
  const known = (saved ?? []).filter((id, i, a) => TABS.some((t) => t.id === id) && a.indexOf(id) === i);
  return [...known.map((id) => TABS.find((t) => t.id === id)!), ...TABS.filter((t) => !known.includes(t.id))];
}

// "3 places to visit", "1 done book to read", "2 things". `adj` slots in after the number.
export function countOf(n: number, tab?: TabId | null, adj?: string): string {
  const t = tab ? TABS.find((x) => x.id === tab) : undefined;
  return [n, adj, t ? (n === 1 ? t.one : t.many) : n === 1 ? 'thing' : 'things'].filter((x) => x !== undefined && x !== '').join(' ');
}

export const sentence = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

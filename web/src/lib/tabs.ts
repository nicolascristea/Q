// Keep in sync with supabase/functions/q-api/tabs.ts
export const TABS = [
  { id: 'places', label: 'Places' },
  { id: 'events', label: 'Events' },
  { id: 'film', label: 'Film & TV' },
  { id: 'music', label: 'Music' },
  { id: 'books', label: 'Books' },
  { id: 'travel', label: 'Travel' },
  { id: 'experiences', label: 'Experiences' },
  { id: 'design', label: 'Art & Design' },
  { id: 'products', label: 'Products' },
  { id: 'articles', label: 'Articles' },
  { id: 'content', label: 'Content' },
] as const;
export type TabId = (typeof TABS)[number]['id'];

// Item categories ("kind"), each with the tab it lands in. Keep in sync with KINDS in supabase/functions/q-api/index.ts.
// A place can also land in Travel, depending on how far away it is.
export const KINDS = [
  { id: 'place', label: 'Place', tab: 'Places' },
  { id: 'film', label: 'Film', tab: 'Film & TV' },
  { id: 'tv', label: 'TV show', tab: 'Film & TV' },
  { id: 'game', label: 'Game', tab: 'Film & TV' },
  { id: 'track', label: 'Track', tab: 'Music' },
  { id: 'album', label: 'Album', tab: 'Music' },
  { id: 'artist', label: 'Artist', tab: 'Music' },
  { id: 'podcast', label: 'Podcast', tab: 'Music' },
  { id: 'book', label: 'Book', tab: 'Books' },
  { id: 'deal', label: 'Travel deal', tab: 'Travel' },
  { id: 'design', label: 'Art & design', tab: 'Art & Design' },
  { id: 'website', label: 'Website', tab: 'Apps' },
  { id: 'app', label: 'App', tab: 'Apps' },
  { id: 'tool', label: 'Tool', tab: 'Apps' },
  { id: 'video', label: 'Video', tab: 'Film & TV' },
  { id: 'recipe', label: 'Recipe', tab: 'Food' },
  { id: 'tip', label: 'Tip', tab: 'Tips' },
  { id: 'article', label: 'Article', tab: 'Articles' },
  { id: 'product', label: 'Product', tab: 'Products' },
  { id: 'event', label: 'Event', tab: 'Events' },
  { id: 'style', label: 'Style', tab: 'Style' },
  { id: 'other', label: 'Other', tab: 'Articles' },
] as const;

// The types each category can have (catch.entities.subtype), the same words the daily run uses and the tab chips filter on.
// Categories that aren't listed (tips, apps, products, podcasts…) are sorted by topic or not at all, so they have no type to pick.
// A tutorial video lands in Tips rather than Film & TV.
const SCREEN = ['drama', 'comedy', 'thriller', 'scifi', 'romance', 'crime', 'animation', 'documentary'];
const SOUND = ['pop', 'rock', 'electronic', 'hiphop', 'indie', 'classical', 'jazz'];
export const TYPES: Partial<Record<(typeof KINDS)[number]['id'], string[]>> = {
  place: ['restaurant', 'cafe', 'bakery', 'bar', 'shop', 'hotel', 'spa', 'museum', 'venue', 'landmark', 'park', 'trail', 'viewpoint', 'town'],
  event: ['concert', 'festival', 'market', 'exhibition', 'theatre', 'talk', 'class', 'sports'],
  film: SCREEN,
  tv: SCREEN,
  video: ['documentary', 'music_video', 'tutorial'],
  track: SOUND,
  album: SOUND,
  artist: SOUND,
  book: ['fiction', 'nonfiction', 'biography', 'design'],
  deal: ['flight', 'product', 'sports'],
  design: ['branding', 'poster', 'typography', 'illustration', 'photography', 'architecture', 'interior', 'object', 'packaging', 'interface'],
  recipe: ['mains', 'sides', 'salads', 'sauces', 'breakfast', 'baking', 'desserts', 'drinks', 'preserves'],
  style: ['fashion', 'beauty', 'interiors'],
  article: ['ai_work', 'culture', 'design', 'health', 'mind', 'science'],
};
export const typesOf = (kind: string): string[] => TYPES[kind as keyof typeof TYPES] ?? [];

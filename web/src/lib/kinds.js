// Item categories ("kind"), each with the tab it lands in. Keep in sync with KINDS in supabase/functions/q-api/index.ts.
// A place can also land in Travel or Experiences, depending on how far away it is and whether you want to try or buy it.
export const KINDS = [
    { id: 'place', label: 'Place', tab: 'Places' },
    { id: 'film', label: 'Film', tab: 'Film & TV' },
    { id: 'tv', label: 'TV show', tab: 'Film & TV' },
    { id: 'track', label: 'Track', tab: 'Music' },
    { id: 'album', label: 'Album', tab: 'Music' },
    { id: 'artist', label: 'Artist', tab: 'Music' },
    { id: 'podcast', label: 'Podcast', tab: 'Music' },
    { id: 'book', label: 'Book', tab: 'Books' },
    { id: 'deal', label: 'Travel deal', tab: 'Travel' },
    { id: 'design', label: 'Art & design', tab: 'Art & Design' },
    { id: 'website', label: 'Website', tab: 'Content' },
    { id: 'app', label: 'App', tab: 'Content' },
    { id: 'tool', label: 'Tool', tab: 'Content' },
    { id: 'video', label: 'Video', tab: 'Content' },
    { id: 'article', label: 'Article', tab: 'Articles' },
    { id: 'product', label: 'Product', tab: 'Products' },
    { id: 'event', label: 'Event', tab: 'Events' },
    { id: 'style', label: 'Style', tab: 'Style' },
    { id: 'other', label: 'Other', tab: 'Content' },
];

// Design Library bridge: moving a catch into public.design_library (Nick's Selflux Design Library).
// Q queues the move (entities.details.library); the Mac mini's library step looks at the image, writes the
// description and tags, makes the thumbnail, and hands them back to POST /library/:id/done, which files it.

// The first six are what Q's Move sheet offers. The library's own tabs (SelfluxWebsite design-library/taxonomy.js)
// add graphic, illustration, film and space, which its Add sheet can file under directly.
export const LIBRARY_CATEGORIES = ['poster', 'art', 'website', 'motion-graphics', 'photo', 'reference',
  'graphic', 'illustration', 'film', 'space'] as const;
export type LibraryCategory = typeof LIBRARY_CATEGORIES[number];

// Folders in the DesignReferences bucket, beside the existing Posters/original and Posters/thumbnails.
export const LIBRARY_FOLDERS: Record<LibraryCategory, string> = {
  poster: 'Posters', art: 'Art', website: 'Website', 'motion-graphics': 'MotionGraphics', photo: 'Photo', reference: 'Reference',
  graphic: 'Graphic', illustration: 'Illustration', film: 'Film', space: 'Space',
};

// The picture a web page puts forward for sharing (og:image, then twitter:image), made absolute.
export function pageImage(html: string, base: string): string | null {
  const head = html.slice(0, 200_000);
  for (const key of ['og:image:secure_url', 'og:image', 'twitter:image', 'twitter:image:src']) {
    const k = key.replace(/[:]/g, '\\:');
    const m = head.match(new RegExp(`<meta[^>]+(?:property|name)=["']${k}["'][^>]*content=["']([^"']+)["']`, 'i'))
      ?? head.match(new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]*(?:property|name)=["']${k}["']`, 'i'));
    if (m) {
      try { return new URL(m[1].replace(/&amp;/g, '&'), base).href; } catch { /* try the next one */ }
    }
  }
  return null;
}

// A title for a piece added straight to the library, from its file name: "saul-bass_vertigo.jpg" -> "saul bass vertigo".
export function titleFromFile(name: string | null | undefined): string {
  const t = String(name ?? '').replace(/\.[a-z0-9]{2,5}$/i, '').replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim();
  return !t || /^(img|image|screenshot|photo|dsc|pxl)[ 0-9]*$/i.test(t) || /^[0-9 ]+$/.test(t) ? 'Added to the Design Library' : t.slice(0, 200);
}

// Email and note shortcuts. #lib lets Q pick; the others pick the category; #q keeps it in Q.
export const LIBRARY_HASHTAGS: Record<string, LibraryCategory | 'auto' | 'keep'> = {
  lib: 'auto', library: 'auto', poster: 'poster', art: 'art', web: 'website', website: 'website',
  motion: 'motion-graphics', photo: 'photo', ref: 'reference', reference: 'reference', q: 'keep',
};

export function isCategory(v: unknown): v is LibraryCategory {
  return typeof v === 'string' && (LIBRARY_CATEGORIES as readonly string[]).includes(v);
}

// Q's guess from how the catch was filed. Matches the table in the plan doc.
export function guessCategory(kind: string | null, subtype: string | null): LibraryCategory {
  const s = (subtype ?? '').toLowerCase();
  if (s === 'poster' || s === 'typography') return 'poster';
  if (['illustration', 'art', 'generative', 'digital-art', 'digital art'].includes(s)) return 'art';
  if (s === 'interface' || s === 'website' || s === 'web' || kind === 'website') return 'website';
  if (['photography', 'photo', 'still', 'film-still', 'architecture', 'interior'].includes(s)) return 'photo';
  if (s === 'motion' || s === 'animation' || kind === 'video') return 'motion-graphics';
  return 'reference';
}

// The library's rule, read off its 1,087 rows: portrait up to 0.93, square 0.96–1.03, landscape from 1.10.
export function orientation(width: number, height: number): 'portrait' | 'square' | 'landscape' {
  const r = width / height;
  return r < 0.95 ? 'portrait' : r <= 1.05 ? 'square' : 'landscape';
}

// What a note asks for: the first routing hashtag wins, other #words become extra tags.
export function libraryRoute(note: string | null): { route: LibraryCategory | 'auto' | 'keep' | null; tags: string[] } {
  let route: LibraryCategory | 'auto' | 'keep' | null = null;
  const tags: string[] = [];
  for (const m of (note ?? '').matchAll(/(?:^|\s)#([a-z][a-z0-9-]{0,30})\b/gi)) {
    const w = m[1].toLowerCase();
    if (w in LIBRARY_HASHTAGS) { route ??= LIBRARY_HASHTAGS[w]; continue; }
    tags.push(w);
  }
  return { route, tags: [...new Set(tags)] };
}

// Library tags are lowercase words, colours first; keep them tidy whatever the Mac mini sends.
export function cleanTags(v: unknown): string[] {
  if (!Array.isArray(v)) return [];
  return [...new Set(v.map((t) => String(t).trim().toLowerCase().replace(/\s+/g, '-')).filter((t) => /^[a-z0-9][a-z0-9-]{0,39}$/.test(t)))].slice(0, 15);
}

// Width and height straight from a JPEG, PNG or WebP header, so nothing has to decode the image.
export function imageSize(b: Uint8Array): { width: number; height: number } | null {
  if (b.length > 24 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) {
    const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
    return { width: v.getUint32(16), height: v.getUint32(20) };
  }
  if (b.length > 4 && b[0] === 0xff && b[1] === 0xd8) {
    let i = 2;
    while (i + 9 < b.length) {
      if (b[i] !== 0xff) { i++; continue; }
      const marker = b[i + 1];
      if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) { i += 2; continue; }
      const len = (b[i + 2] << 8) | b[i + 3];
      // SOF0..SOF15 except DHT (C4), JPG (C8) and DAC (CC) carry the frame size.
      if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
        return { height: (b[i + 5] << 8) | b[i + 6], width: (b[i + 7] << 8) | b[i + 8] };
      }
      i += 2 + len;
    }
    return null;
  }
  if (b.length > 30 && String.fromCharCode(...b.slice(0, 4)) === 'RIFF' && String.fromCharCode(...b.slice(8, 12)) === 'WEBP') {
    const kind = String.fromCharCode(...b.slice(12, 16));
    if (kind === 'VP8X') return { width: 1 + (b[24] | (b[25] << 8) | (b[26] << 16)), height: 1 + (b[27] | (b[28] << 8) | (b[29] << 16)) };
    if (kind === 'VP8 ') return { width: (b[26] | (b[27] << 8)) & 0x3fff, height: (b[28] | (b[29] << 8)) & 0x3fff };
    if (kind === 'VP8L') {
      const n = b[21] | (b[22] << 8) | (b[23] << 16) | (b[24] << 24);
      return { width: (n & 0x3fff) + 1, height: ((n >> 14) & 0x3fff) + 1 };
    }
  }
  return null;
}

// The path inside the DesignReferences bucket of a library image's public URL, or null when it lives anywhere else
// (so deleting a piece never reaches into another bucket or site).
export function libraryObjectPath(url: string | null | undefined): string | null {
  const m = String(url ?? '').match(/\/storage\/v1\/object\/public\/DesignReferences\/([^?#]+)$/);
  if (!m) return null;
  let p: string;
  try { p = decodeURIComponent(m[1]); } catch { return null; }
  return p && !p.split('/').some((s) => s === '..' || s === '') ? p : null;
}

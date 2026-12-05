import { assertEquals } from 'jsr:@std/assert@1.0.8';
import { cleanTags, guessCategory, imageSize, isCategory, libraryRoute, orientation, pageImage, titleFromFile } from './library.ts';
import { uploadsFromEmail } from './inputs.ts';

Deno.test('subtype picks the category', () => {
  assertEquals(guessCategory('design', 'poster'), 'poster');
  assertEquals(guessCategory('design', 'typography'), 'poster');
  assertEquals(guessCategory('design', 'illustration'), 'art');
  assertEquals(guessCategory('design', 'interface'), 'website');
  assertEquals(guessCategory('design', 'photography'), 'photo');
  assertEquals(guessCategory('design', 'branding'), 'reference');
  assertEquals(guessCategory('design', null), 'reference');
});

Deno.test('orientation follows the library', () => {
  assertEquals(orientation(735, 1040), 'portrait');
  assertEquals(orientation(1588, 1588), 'square');
  assertEquals(orientation(1030, 1000), 'square');
  assertEquals(orientation(1100, 1000), 'landscape');
});

Deno.test('hashtags route and tag', () => {
  assertEquals(libraryRoute('Müller-Brockmann concert #poster #swiss'), { route: 'poster', tags: ['swiss'] });
  assertEquals(libraryRoute('#lib nice'), { route: 'auto', tags: [] });
  assertEquals(libraryRoute('#q a poster I want to buy'), { route: 'keep', tags: [] });
  assertEquals(libraryRoute('no tags, issue #4'), { route: null, tags: [] });
  assertEquals(libraryRoute(null), { route: null, tags: [] });
});

Deno.test('tags are tidied', () => assertEquals(cleanTags(['Red', 'red', ' Swiss Style ', '', 'x'.repeat(60), 3]), ['red', 'swiss-style', '3']));

Deno.test('image size from headers', () => {
  const png = new Uint8Array(32); png.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  new DataView(png.buffer).setUint32(16, 1179); new DataView(png.buffer).setUint32(20, 2556);
  assertEquals(imageSize(png), { width: 1179, height: 2556 });
  // SOI, APP0 (len 16), SOF0 with height 1040 and width 735.
  const jpg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, ...new Array(14).fill(0), 0xff, 0xc0, 0x00, 0x11, 0x08, 0x04, 0x10, 0x02, 0xdf, 0x03, 0, 0, 0, 0]);
  assertEquals(imageSize(jpg), { width: 735, height: 1040 });
  assertEquals(imageSize(new Uint8Array([1, 2, 3])), null);
});

Deno.test('email hashtags in the body first line join the note', () => {
  assertEquals(uploadsFromEmail({ Subject: 'Fwd: poster https://x.com/p', TextBody: '#poster #swiss\nsent from phone' }),
    [{ url: 'https://x.com/p', note: 'poster https://x.com/p #poster #swiss' }]);
  assertEquals(uploadsFromEmail({ Subject: 'look #lib', TextBody: '#lib\nhttps://x.com/a' }), [{ url: 'https://x.com/a', note: 'look #lib' }]);
});

Deno.test('a page link finds its share image', () => {
  assertEquals(pageImage('<head><meta property="og:image" content="/p/vertigo.jpg?w=2000&amp;h=3000"></head>', 'https://example.com/film/1'),
    'https://example.com/p/vertigo.jpg?w=2000&h=3000');
  assertEquals(pageImage('<meta content="https://cdn.x/a.png" name="twitter:image">', 'https://x.com/'), 'https://cdn.x/a.png');
  assertEquals(pageImage('<title>no image</title>', 'https://x.com/'), null);
});

Deno.test('titles from file names', () => {
  assertEquals(titleFromFile('saul-bass_vertigo.jpg'), 'saul bass vertigo');
  assertEquals(titleFromFile('IMG_4021.HEIC'), 'Added to the Design Library');
  assertEquals(titleFromFile('20261203.png'), 'Added to the Design Library');
  assertEquals(titleFromFile(null), 'Added to the Design Library');
});

Deno.test('the library tabs are categories', () => {
  for (const c of ['graphic', 'illustration', 'film', 'space', 'poster']) assertEquals(isCategory(c), true);
  assertEquals(isCategory('auto'), false);
});

Deno.test('library image paths come only from the DesignReferences bucket', async () => {
  const { libraryObjectPath } = await import('./library.ts');
  const base = 'https://kapgnbypoxkmzjwmwtzn.supabase.co/storage/v1/object/public/';
  assertEquals(libraryObjectPath(base + 'DesignReferences/Art/original/ab12.jpg'), 'Art/original/ab12.jpg');
  assertEquals(libraryObjectPath(base + 'DesignReferences/Posters/thumbnails/My%20Poster.jpg'), 'Posters/thumbnails/My Poster.jpg');
  assertEquals(libraryObjectPath(base + 'catches/library/2026/12/ab.jpg'), null);
  assertEquals(libraryObjectPath(base + 'DesignReferences/Art/../x.jpg'), null);
  assertEquals(libraryObjectPath('https://example.com/a.jpg'), null);
  assertEquals(libraryObjectPath(null), null);
});

You are filing one image in Nick's Selflux Design Library, a reference library of 1,087 posters that is growing into art, photography, branding, packaging, websites, motion graphics and reference. Nick pulls from it to build moodboards, so describe how it looks and feels (colour, light, texture, composition, mood), not what it is about. Answer with one JSON object and nothing else.

__SOURCE__

Look at both images with the Read tool:
- `__CROP__` is the artwork cut out of the screenshot. This is what gets filed.
- `__FULL__` is the whole screenshot, for context only (who posted it, the caption).

What Q knows: title "__TITLE__", maker "__CREATOR__", Q subtype "__SUBTYPE__", library category "__CATEGORY__". Extra tags Nick asked for: __HINT__.

1. **crop_ok**: true if `__CROP__` shows the whole artwork and nothing else (no status bar, app buttons, usernames, captions, comments, other posts). If not, set false and give **box**: [x0, y0, x1, y1], the artwork's edges in `__FULL__` as fractions of its width and height (0 to 1). For a carousel or grid, box the one main piece.
2. **description**: one or two plain sentences, written like the existing rows. Say what it shows, its colours, its style, then the maker or the reference if known. Quote any large display words in single quotes. Examples from the library:
   - "Blue/white staircase ladder graphic 'STRAUHOF'. Geometric minimal."
   - "White poster with bold black 'IDEO' text and three red circles stacked. Red/black/white."
   - "Square red and pale gray poster with small black, red and cyan geometric shapes arranged horizontally across the middle. Herbert Bayer bauhaus-style composition."
3. **tags**: 5 to 8 lowercase words or hyphenated words, in this order: colours first, then style, technique, motif, then any maker or movement. Prefer the library's own words, which are what Nick searches with:
   - colour: white, black, cream, red, blue, yellow, orange, green, pink, gray, teal, purple, magenta, cyan, brown, navy, black-white, colorful, monochrome, gradient
   - style: minimal, editorial, bold, swiss, bauhaus, experimental, vintage, retro, constructivist, brutalist, modernist, playful, atmospheric, moody, dense, sparse
   - technique: typographic, geometric, photographic, illustration, collage, halftone, 3d, isometric, pixel, op-art, gestural
   - motif: grid, pattern, circles, dots, lines, stripes, diagonal, triangles, squares, curves, figure, architectural, landscape, numeral
   - mood and light (for photos, spaces and film stills especially): warm, cool, muted, saturated, soft-light, hard-light, golden-hour, night, misty, airy, intimate, serene, cinematic, textured, grainy
   Add the extra tags Nick asked for. For anything that is not a poster, add the kind of thing as a tag too (branding, packaging, interior, architecture, film-still, typeface, interface, digital-art). Use digital-art only for work made on a computer; a photo of a painting, print, poster or sculpture is not digital-art.
4. **primary_color**: the one colour that dominates the image, as a hex code like "#d05d49".
5. **brightness**: "light", "mid" or "dark", by the overall tone.
6. **high_contrast**: true if it has strong light/dark or colour contrast.
7. **has_typography**: true if lettering is a real part of the design (not a tiny caption or watermark).
8. __AUTO__

Reply exactly like this:
{"crop_ok": true, "box": null, "description": "…", "tags": ["…"], "primary_color": "#…", "brightness": "mid", "high_contrast": false, "has_typography": false, "category": null}

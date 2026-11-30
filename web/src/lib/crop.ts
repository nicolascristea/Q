// Finds the photo inside a social-media screenshot so it can be shown as a square,
// without the iOS status bar, the poster's header, the caption or the comments.
// Everything happens in the browser on a small copy of the image; the original is never changed.

// A square, as fractions of the full image: x, y is the top-left corner, w and h are its size.
export type Crop = { x: number; y: number; w: number; h: number };

const SAMPLE_WIDTH = 96;      // analyse a small copy
const BG_DISTANCE = 48;       // |dR|+|dG|+|dB| under this counts as "background"
const BG_SHARE = 0.55;        // a row or column that is mostly background is app chrome, not photo
const EDGE_BAND = 0.02;       // top and bottom slice used to learn the app's background colour
const MIN_BAND = 0.2;         // the photo must be at least this much of the screenshot, or give up
const INSET = 0.015;          // trim the edge of the band so no border or rounded corner leaks in
const GAP_ROWS = 2;           // bridge tiny gaps (a thin line that happens to match the background)

type Rgb = [number, number, number];
const near = (d: Uint8ClampedArray, i: number, bg: Rgb) =>
  Math.abs(d[i] - bg[0]) + Math.abs(d[i + 1] - bg[1]) + Math.abs(d[i + 2] - bg[2]) < BG_DISTANCE;

// The app's background colour: the most common colour in the very top and bottom rows (status bar, home bar).
function backgroundOf(d: Uint8ClampedArray, w: number, h: number): Rgb {
  const edge = Math.max(1, Math.round(h * EDGE_BAND));
  const buckets = new Map<number, { n: number; r: number; g: number; b: number }>();
  for (let y = 0; y < h; y++) {
    if (y >= edge && y < h - edge) continue;
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const k = ((d[i] >> 4) << 8) | ((d[i + 1] >> 4) << 4) | (d[i + 2] >> 4);
      const b = buckets.get(k) ?? { n: 0, r: 0, g: 0, b: 0 };
      b.n++; b.r += d[i]; b.g += d[i + 1]; b.b += d[i + 2];
      buckets.set(k, b);
    }
  }
  let best = { n: 0, r: 255, g: 255, b: 255 };
  for (const b of buckets.values()) if (b.n > best.n) best = b;
  const n = Math.max(1, best.n);
  return [best.r / n, best.g / n, best.b / n];
}

// The longest run of true values, after bridging gaps of up to `gap` false values. Returns [start, end).
function longestRun(flags: boolean[], gap: number): [number, number] | null {
  const f = flags.slice();
  for (let i = 0; i < f.length; i++) {
    if (f[i]) continue;
    let j = i;
    while (j < f.length && !f[j]) j++;
    if (i > 0 && j < f.length && j - i <= gap) for (let k = i; k < j; k++) f[k] = true;
    i = j;
  }
  let best: [number, number] | null = null;
  for (let i = 0; i < f.length; i++) {
    if (!f[i]) continue;
    let j = i;
    while (j < f.length && f[j]) j++;
    if (!best || j - i > best[1] - best[0]) best = [i, j];
    i = j;
  }
  return best;
}

// Pure version of the detection: takes RGBA pixels of the small copy plus the real image size.
export function cropFromPixels(d: Uint8ClampedArray, w: number, h: number, imgW: number, imgH: number): Crop | null {
  const bg = backgroundOf(d, w, h);

  // 1. Rows: photo rows are the ones that are not mostly background. Take the longest run of them.
  const rowIsPhoto: boolean[] = [];
  for (let y = 0; y < h; y++) {
    let bgCount = 0;
    for (let x = 0; x < w; x++) if (near(d, (y * w + x) * 4, bg)) bgCount++;
    rowIsPhoto.push(bgCount / w < BG_SHARE);
  }
  const rows = longestRun(rowIsPhoto, GAP_ROWS);
  if (!rows || (rows[1] - rows[0]) / h < MIN_BAND) return null;

  // 2. Columns, inside those rows only: handles photos with margins at the sides (carousels, letterboxing).
  const colIsPhoto: boolean[] = [];
  for (let x = 0; x < w; x++) {
    let bgCount = 0;
    for (let y = rows[0]; y < rows[1]; y++) if (near(d, (y * w + x) * 4, bg)) bgCount++;
    colIsPhoto.push(bgCount / (rows[1] - rows[0]) < BG_SHARE);
  }
  let cols = longestRun(colIsPhoto, GAP_ROWS);
  if (!cols || (cols[1] - cols[0]) / w < MIN_BAND) cols = [0, w];

  // 3. Band in fractions of the image, trimmed a little.
  const x0 = cols[0] / w + INSET, x1 = cols[1] / w - INSET;
  const y0 = rows[0] / h + INSET, y1 = rows[1] / h - INSET;
  const bandW = (x1 - x0) * imgW, bandH = (y1 - y0) * imgH;
  const side = Math.min(bandW, bandH);
  if (!(side > 0)) return null;

  // 4. The biggest square that fits in the band, centred.
  const cw = side / imgW, ch = side / imgH;
  return {
    x: Math.min(Math.max((x0 + x1) / 2 - cw / 2, 0), 1 - cw),
    y: Math.min(Math.max((y0 + y1) / 2 - ch / 2, 0), 1 - ch),
    w: cw, h: ch,
  };
}

// Browser wrapper: draws the loaded image small, reads its pixels, and finds the crop.
// Returns null when the image can't be read (cross-origin) or no clear photo is found; callers then centre-crop.
export function detectCrop(img: HTMLImageElement): Crop | null {
  const imgW = img.naturalWidth, imgH = img.naturalHeight;
  if (!imgW || !imgH) return null;
  const w = SAMPLE_WIDTH, h = Math.max(1, Math.round((imgH * w) / imgW));
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;
  try {
    ctx.drawImage(img, 0, 0, w, h);
    return cropFromPixels(ctx.getImageData(0, 0, w, h).data, w, h, imgW, imgH);
  } catch {
    return null;
  }
}

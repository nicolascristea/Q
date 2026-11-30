import { useState } from 'react';
import { detectCrop, type Crop } from '../lib/crop';

// Remembered per image (ignoring the signed-URL query string, which changes on every request).
const cache = new Map<string, Crop | null>();

// A square picture of just the photo inside a screenshot. Until the photo is found (or when it can't be),
// it shows a plain centred square. Pass the width in className, e.g. "w-full" or "h-24 w-24".
export function CropImage({ src, alt = '', className = '' }: { src: string; alt?: string; className?: string }) {
  const key = src.split('?')[0];
  const [crop, setCrop] = useState<Crop | null>(cache.get(key) ?? null);
  const [cors, setCors] = useState(true);

  function onLoad(e: React.SyntheticEvent<HTMLImageElement>) {
    if (cache.has(key)) { setCrop(cache.get(key) ?? null); return; }
    const found = cors ? detectCrop(e.currentTarget) : null;
    cache.set(key, found);
    setCrop(found);
  }

  return (
    <div className={`relative aspect-square overflow-hidden ${className}`}>
      <img
        src={src} alt={alt} loading="lazy" crossOrigin={cors ? 'anonymous' : undefined}
        onLoad={onLoad} onError={() => { if (cors) setCors(false); }}
        className={crop ? 'absolute max-w-none' : 'h-full w-full object-cover object-center'}
        style={crop ? { width: `${100 / crop.w}%`, left: `${(-crop.x / crop.w) * 100}%`, top: `${(-crop.y / crop.h) * 100}%` } : undefined}
      />
    </div>
  );
}

import { useState, type ImgHTMLAttributes } from 'react';

// Phone screenshots are tall (an iPhone is about 0.46 wide per 1 high). Their top ~12% is the
// status bar plus the app's header (Instagram's logo bar), and the bottom ~9% is the tab bar.
// This shifts the crop down past the top chrome, keeping the original image untouched.
const PHONE_RATIO = 0.62; // anything narrower than this is treated as a phone screenshot
const TOP_CHROME = 0.12;
const BOTTOM_CHROME = 0.09;

// For an image of ratio r (w/h) cropped with object-fit: cover into a box of ratio b,
// the visible slice is r/b of the image height; object-position y% moves that slice through
// the hidden remainder. Start the slice just under the top chrome, without running into the bottom bar.
export function cropY(imageRatio: number, boxRatio: number): number {
  const visible = imageRatio / boxRatio;
  if (imageRatio >= PHONE_RATIO || visible >= 1) return 0;
  const hidden = 1 - visible;
  const start = Math.min(TOP_CHROME, Math.max(0, 1 - BOTTOM_CHROME - visible));
  return Math.min(1, start / hidden);
}

export function Shot({ boxRatio, className = '', style, ...rest }: ImgHTMLAttributes<HTMLImageElement> & { boxRatio: number }) {
  const [y, setY] = useState(0);
  return (
    <img {...rest} className={`object-cover ${className}`}
      style={{ ...style, objectPosition: `50% ${(y * 100).toFixed(1)}%` }}
      onLoad={(e) => {
        const { naturalWidth: w, naturalHeight: h } = e.currentTarget;
        if (w && h) setY(cropY(w / h, boxRatio));
        rest.onLoad?.(e);
      }} />
  );
}

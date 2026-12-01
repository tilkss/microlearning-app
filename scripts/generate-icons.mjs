// Generates PWA icons from an inline SVG. Run: node scripts/generate-icons.mjs
import sharp from "sharp";
import { mkdirSync } from "node:fs";

const BG = "#18181b";
const STAR = "#fbbf24";
// Four-point "spark" star centred in a 100×100 box, scaled by `s`.
const star = (s) => {
  const c = 50, r = 34 * s, w = 9 * s;
  return `<path fill="${STAR}" d="M${c} ${c - r} C${c + w * 0.6} ${c - w} ${c + w} ${c - w * 0.6} ${c + r} ${c}
    C${c + w} ${c + w * 0.6} ${c + w * 0.6} ${c + w} ${c} ${c + r}
    C${c - w * 0.6} ${c + w} ${c - w} ${c + w * 0.6} ${c - r} ${c}
    C${c - w} ${c - w * 0.6} ${c - w * 0.6} ${c - w} ${c} ${c - r}Z"/>
    <circle cx="${c + 22 * s}" cy="${c - 22 * s}" r="${4.5 * s}" fill="${STAR}" opacity="0.85"/>`;
};
const svg = ({ rounded, scale }) => Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
    <rect width="100" height="100" rx="${rounded ? 22 : 0}" fill="${BG}"/>${star(scale)}</svg>`,
);

mkdirSync("public/icons", { recursive: true });
const jobs = [
  ["public/icons/icon-192.png", 192, { rounded: true, scale: 1 }],
  ["public/icons/icon-512.png", 512, { rounded: true, scale: 1 }],
  // Maskable: full-bleed background, star inside the 80% safe zone.
  ["public/icons/maskable-512.png", 512, { rounded: false, scale: 0.72 }],
  // iOS applies its own rounding, so no transparent corners.
  ["public/icons/apple-touch-icon.png", 180, { rounded: false, scale: 0.9 }],
  ["src/app/icon.png", 64, { rounded: true, scale: 1 }],
];
for (const [file, size, opts] of jobs) {
  await sharp(svg(opts)).resize(size, size).png().toFile(file);
  console.log("wrote", file);
}

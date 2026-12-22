// Redraws the Android launcher icons from assets/icon.svg. Run: node scripts/make-icons.mjs
import { readFileSync } from 'node:fs';
import sharp from 'sharp';

const art = readFileSync(new URL('../assets/icon.svg', import.meta.url), 'utf8');
const res = new URL('../android/app/src/main/res/', import.meta.url).pathname;
const inner = art.replace(/<svg[^>]*>|<\/svg>/g, '');
const legacy = (shape) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="18 18 72 72">${shape}${inner}</svg>`);

for (const [dpi, scale] of Object.entries({ mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 })) {
  const out = (name) => `${res}mipmap-${dpi}/${name}.png`;
  const draw = (svg, px) => sharp(svg, { density: 600 }).resize(px, px).png();
  await draw(Buffer.from(art), 108 * scale).toFile(out('ic_launcher_foreground'));
  await draw(legacy('<rect x="18" y="18" width="72" height="72" rx="14" fill="#0b4f60"/>'), 48 * scale).toFile(out('ic_launcher'));
  await draw(legacy('<circle cx="54" cy="54" r="36" fill="#0b4f60"/>'), 48 * scale).toFile(out('ic_launcher_round'));
}

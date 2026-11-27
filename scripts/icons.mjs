// Genera los iconos PNG y las imágenes marcadoras de posición.  Uso: npm run icons
import { writeFile } from 'node:fs/promises';
import sharp from 'sharp';

const mark = (scale) => `<g transform="translate(256 256) scale(${scale}) translate(-256 -256)">
  <path d="M256 70 410 130v110c0 104-66 170-154 202-88-32-154-98-154-202V130z" fill="#fff"/>
  <path d="M142 262h62l30-76 48 150 30-74h58" fill="none" stroke="#14c8bd" stroke-width="30" stroke-linecap="round" stroke-linejoin="round"/></g>`;
const svg = (rx, scale) => `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512"><rect width="512" height="512" rx="${rx}" fill="#0b2447"/>${mark(scale)}</svg>`;

await writeFile('public/icons/icon.svg', svg(112, 1));
for (const [file, size, source] of [
  ['icon-192.png', 192, svg(112, 1)], ['icon-512.png', 512, svg(112, 1)],
  ['maskable-512.png', 512, svg(0, 0.8)], ['apple-touch-icon.png', 180, svg(0, 0.92)],
]) await sharp(Buffer.from(source)).resize(size, size).png().toFile(`public/icons/${file}`);

const drawings = {
  hero: '<rect x="150" y="80" width="360" height="220" rx="16"/><path d="M110 330h440"/><rect x="540" y="130" width="120" height="220" rx="20"/>',
  celular: '<rect x="325" y="60" width="150" height="280" rx="26"/><path d="M380 308h40"/>',
  computadora: '<rect x="210" y="80" width="380" height="230" rx="16"/><path d="M160 340h480"/>',
  tablet: '<rect x="270" y="60" width="260" height="280" rx="26"/><path d="M380 310h40"/>',
  consejos: '<path d="M370 300h60M380 335h40M400 60a90 90 0 0 0-50 165v40h100v-40A90 90 0 0 0 400 60z"/>',
};
for (const [name, shapes] of Object.entries(drawings)) {
  await writeFile(`public/images/placeholder-${name}.svg`, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500">
<rect width="800" height="500" fill="#e8f2ff"/><rect x="14" y="14" width="772" height="472" rx="14" fill="none" stroke="#4f9cf9" stroke-width="3" stroke-dasharray="14 10"/>
<g fill="none" stroke="#12386e" stroke-width="10" stroke-linecap="round">${shapes}</g>
<g font-family="system-ui,sans-serif" text-anchor="middle" fill="#0b2447"><text x="400" y="410" font-size="34" font-weight="700">AGREGA TU IMAGEN</text>
<text x="400" y="452" font-size="28">images/${name}.jpg (800 × 500)</text></g></svg>\n`);
}
console.log('Iconos y marcadores generados.');

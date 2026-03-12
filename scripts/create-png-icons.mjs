/**
 * Generates PNG icons from the SVG using @resvg/resvg-js
 * Run: node scripts/create-png-icons.mjs
 * Install first: npm install --save-dev @resvg/resvg-js
 */
import { Resvg } from '@resvg/resvg-js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const iconsDir = path.join(__dirname, '../public/icons');
const svgPath = path.join(iconsDir, 'icon.svg');
const svgContent = fs.readFileSync(svgPath, 'utf-8');

const sizes = [
  { size: 192, name: 'icon-192.png' },
  { size: 512, name: 'icon-512.png' },
  { size: 180, name: 'apple-touch-icon.png' },
];

for (const { size, name } of sizes) {
  const resvg = new Resvg(svgContent, {
    fitTo: { mode: 'width', value: size },
  });
  const pngData = resvg.render().asPng();
  fs.writeFileSync(path.join(iconsDir, name), pngData);
  console.log(`Generated ${name} (${size}x${size})`);
}

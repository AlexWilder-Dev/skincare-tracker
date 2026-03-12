#!/usr/bin/env node
/**
 * Generates PWA icons using sharp or canvas
 * Run: node scripts/generate-icons.js
 */
const fs = require('fs');
const path = require('path');

const iconsDir = path.join(__dirname, '../public/icons');
if (!fs.existsSync(iconsDir)) fs.mkdirSync(iconsDir, { recursive: true });

// Generate SVG icon
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <rect width="512" height="512" fill="#0F1117"/>
  <!-- Outer glow circle -->
  <circle cx="256" cy="256" r="120" fill="none" stroke="#0D9488" stroke-width="3" opacity="0.3"/>
  <circle cx="256" cy="256" r="90" fill="none" stroke="#0D9488" stroke-width="2" opacity="0.5"/>
  <!-- Sparkle / gleam shape -->
  <!-- Vertical bar -->
  <ellipse cx="256" cy="256" rx="12" ry="80" fill="#14B8A6" opacity="0.9"/>
  <!-- Horizontal bar -->
  <ellipse cx="256" cy="256" rx="80" ry="12" fill="#14B8A6" opacity="0.9"/>
  <!-- Diagonal bars -->
  <ellipse cx="256" cy="256" rx="9" ry="56" fill="#14B8A6" opacity="0.6" transform="rotate(45 256 256)"/>
  <ellipse cx="256" cy="256" rx="9" ry="56" fill="#14B8A6" opacity="0.6" transform="rotate(-45 256 256)"/>
  <!-- Center dot -->
  <circle cx="256" cy="256" r="14" fill="#2DD4BF"/>
  <!-- Small sparkle dots -->
  <circle cx="256" cy="156" r="5" fill="#2DD4BF" opacity="0.8"/>
  <circle cx="256" cy="356" r="5" fill="#2DD4BF" opacity="0.8"/>
  <circle cx="156" cy="256" r="5" fill="#2DD4BF" opacity="0.8"/>
  <circle cx="356" cy="256" r="5" fill="#2DD4BF" opacity="0.8"/>
</svg>`;

fs.writeFileSync(path.join(iconsDir, 'icon.svg'), svg);
console.log('SVG icon written. Use a tool like Inkscape, rsvg-convert, or sharp to convert to PNG.');
console.log('Alternatively, use the SVG directly as the icon source.');

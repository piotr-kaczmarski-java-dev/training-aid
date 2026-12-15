// Generates the app icons (PNG + SVG) without any image dependencies.
// Run: npm run icons   (outputs to public/icons; commit the results)
import { mkdirSync, writeFileSync } from 'node:fs';
import { crc32, deflateSync } from 'node:zlib';

const BG = [0x10, 0x14, 0x18];
const FG = [0xa3, 0xe6, 0x35]; // lime accent, matches --accent in styles.css

// Shapes in a 512×512 design space: [x0, y0, x1, y1, radius]
const SHAPES = [
  [140, 241, 372, 271, 6], // bar
  [150, 166, 192, 346, 14], // inner plates
  [320, 166, 362, 346, 14],
  [110, 196, 146, 316, 12], // outer plates
  [366, 196, 402, 316, 12],
];

function inRoundRect(x, y, [x0, y0, x1, y1, r]) {
  if (x < x0 || x > x1 || y < y0 || y > y1) return false;
  const cx = Math.min(Math.max(x, x0 + r), x1 - r);
  const cy = Math.min(Math.max(y, y0 + r), y1 - r);
  return (x - cx) ** 2 + (y - cy) ** 2 <= r * r;
}

function render(size, { bgRadius }) {
  const px = Buffer.alloc(size * size * 4);
  const SS = 4; // supersampling for anti-aliasing
  const scale = 512 / size;
  const bgShape = [0, 0, 512, 512, bgRadius];
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      let bg = 0;
      let fg = 0;
      for (let sy = 0; sy < SS; sy++)
        for (let sx = 0; sx < SS; sx++) {
          const X = (x + (sx + 0.5) / SS) * scale;
          const Y = (y + (sy + 0.5) / SS) * scale;
          if (!inRoundRect(X, Y, bgShape)) continue;
          bg++;
          if (SHAPES.some((s) => inRoundRect(X, Y, s))) fg++;
        }
      const n = SS * SS;
      const i = (y * size + x) * 4;
      const f = bg ? fg / bg : 0;
      for (let c = 0; c < 3; c++) px[i + c] = Math.round(BG[c] * (1 - f) + FG[c] * f);
      px[i + 3] = Math.round((bg / n) * 255);
    }
  return png(size, px);
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td) >>> 0);
  return Buffer.concat([len, td, crc]);
}

function png(size, rgba) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  const raw = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0; // filter: none
    rgba.copy(raw, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const hex = (c) => `#${c.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
<rect width="512" height="512" rx="96" fill="${hex(BG)}"/>
${SHAPES.map(([x0, y0, x1, y1, r]) => `<rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" rx="${r}" fill="${hex(FG)}"/>`).join('\n')}
</svg>
`;

const out = new URL('../public/icons/', import.meta.url);
mkdirSync(out, { recursive: true });
writeFileSync(new URL('icon-192.png', out), render(192, { bgRadius: 96 }));
writeFileSync(new URL('icon-512.png', out), render(512, { bgRadius: 96 }));
writeFileSync(new URL('icon-maskable-512.png', out), render(512, { bgRadius: 0 }));
writeFileSync(new URL('icon.svg', out), svg);
console.log('Icons written to public/icons');

// Renders PDF pages to PNG images in work/pages/<pdf-name>/, optionally cut into zoomed tiles,
// so tables and tick grids can be read as a person would. Output is git-ignored.
//
//   node tools/pipeline/render-pages.mjs --pdf <file.pdf> --pages 5 [--scale 2] [--tiles 2x3]
//   --pages accepts "5", "1-6" or "2,5,9"; --tiles RxC splits each page into rows x columns.
import fs from 'node:fs';
import path from 'node:path';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { createCanvas, loadImage } from '@napi-rs/canvas';

const args = process.argv.slice(2);
const opt = (name, fallback) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : fallback; };
const pdfPath = opt('pdf');
if (!pdfPath || !fs.existsSync(pdfPath)) {
  console.error('Usage: node tools/pipeline/render-pages.mjs --pdf <file.pdf> --pages 5 [--scale 2] [--tiles 2x3]');
  process.exit(1);
}
const scale = Number(opt('scale', '1.5'));
const [rows, cols] = opt('tiles', '1x1').split('x').map(Number);

const parsePages = (spec, total) => spec === 'all' || !spec
  ? Array.from({ length: total }, (_, i) => i + 1)
  : spec.split(',').flatMap(part => {
      const [a, b] = part.split('-').map(Number);
      return b ? Array.from({ length: b - a + 1 }, (_, i) => a + i) : [a];
    }).filter(n => n >= 1 && n <= total);

const doc = await getDocument({ data: new Uint8Array(fs.readFileSync(pdfPath)), useSystemFonts: true, verbosity: 0 }).promise;
const name = path.basename(pdfPath, '.pdf').replace(/[^A-Za-z0-9._-]+/g, '_');
const outDir = path.resolve('work', 'pages', name);
fs.mkdirSync(outDir, { recursive: true });

for (const n of parsePages(opt('pages', 'all'), doc.numPages)) {
  const page = await doc.getPage(n);
  const viewport = page.getViewport({ scale });
  const { canvas, context } = doc.canvasFactory.create(Math.ceil(viewport.width), Math.ceil(viewport.height));
  await page.render({ canvasContext: context, viewport, canvas }).promise;
  const full = canvas.toBuffer('image/png');
  const base = `p${String(n).padStart(2, '0')}`;
  if (rows === 1 && cols === 1) {
    fs.writeFileSync(path.join(outDir, `${base}.png`), full);
    console.log(`${base}.png  ${canvas.width}x${canvas.height}`);
  } else {
    const img = await loadImage(full);
    const tw = Math.ceil(img.width / cols), th = Math.ceil(img.height / rows);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const tile = createCanvas(tw, th);
      tile.getContext('2d').drawImage(img, c * tw, r * th, tw, th, 0, 0, tw, th);
      const file = `${base}_r${r + 1}c${c + 1}.png`;
      fs.writeFileSync(path.join(outDir, file), tile.toBuffer('image/png'));
      console.log(`${file}  ${tw}x${th}`);
    }
  }
  page.cleanup();
}
await doc.destroy();
console.log(`saved to ${outDir}`);

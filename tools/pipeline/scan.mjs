// Scans a folder of brochures (one sub-folder per brand) and writes an inventory:
// which pages have text, which look like specification or feature pages, and which
// units each brand uses. Extracted text goes to work/ (git-ignored, never committed).
//
//   npm run pipeline:scan -- --src "C:\path\to\Car-brochures"
import fs from 'node:fs';
import path from 'node:path';
import { readPdfText } from './core/pdf-text.mjs';

const args = process.argv.slice(2);
const opt = name => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : undefined; };
const src = opt('src') ?? process.env.BROCHURE_DIR;
const force = args.includes('--force');
if (!src || !fs.existsSync(src)) {
  console.error('Usage: npm run pipeline:scan -- --src <brochure folder> [--force]');
  process.exit(1);
}

const WORK = path.resolve('work');
const TEXT_DIR = path.join(WORK, 'text');
const INVENTORY = path.join(WORK, 'inventory.json');
fs.mkdirSync(TEXT_DIR, { recursive: true });

// A specification page is dense with measurements (3995 mm, 112 Nm, 1197 cc); a feature page is dense with feature words.
const MEASURE = /\d[\d.,]*\s*(mm|kg|litres?|l\b|cc|nm|kw|ps|rpm|km\/l|km\/kg|kwh|v\b|inch|")/i;
const FEATURE_WORDS = ['airbag', 'abs', 'ebd', 'esc', 'sunroof', 'touchscreen', 'android auto', 'carplay', 'cruise', 'keyless',
  'headlamp', 'alloy', 'wireless', 'camera', 'sensor', 'isofix', 'tpms', 'ventilated', 'seat', 'speaker', 'led', 'wiper', 'armrest'];
// Letters on either side would make a different word; digits are fine, so "147kW" counts.
const unit = word => new RegExp(`(?<![a-z])${word}(?![a-z])`, 'gi');
const UNITS = { bhp: unit('bhp'), PS: unit('ps'), kW: unit('kw'), hp: unit('hp'), 'km/l': /km\s*\/\s*l(?![a-z])|(?<![a-z])kmpl(?![a-z])/gi,
  'km/kg': /km\s*\/\s*kg/gi, kWh: unit('kwh'), Nm: unit('nm'), 'km/charge': /km\s*\/\s*charge/gi };

const distinctHits = (text, words) => words.filter(w => text.includes(w)).length;
const unitCounts = text => Object.fromEntries(Object.entries(UNITS).map(([k, re]) => [k, (text.match(re) ?? []).length]).filter(([, n]) => n > 0));

const previous = fs.existsSync(INVENTORY) ? JSON.parse(fs.readFileSync(INVENTORY, 'utf8')) : { files: {} };
const files = {};

const brands = fs.readdirSync(src, { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name).sort();
for (const brand of brands) {
  const pdfs = fs.readdirSync(path.join(src, brand)).filter(f => f.toLowerCase().endsWith('.pdf')).sort();
  for (const file of pdfs) {
    const full = path.join(src, brand, file);
    const stat = fs.statSync(full);
    const key = `${brand}/${file}`;
    const cached = previous.files[key];
    if (!force && cached && cached.size === stat.size && cached.mtimeMs === stat.mtimeMs) {
      files[key] = cached;
      console.log(`cached   ${key}`);
      continue;
    }
    const started = Date.now();
    const { pages } = await readPdfText(full);
    const outDir = path.join(TEXT_DIR, brand, path.basename(file, '.pdf').replace(/[^A-Za-z0-9._-]+/g, '_'));
    fs.mkdirSync(outDir, { recursive: true });
    const info = pages.map(p => {
      const text = p.lines.join('\n');
      fs.writeFileSync(path.join(outDir, `p${String(p.page).padStart(2, '0')}.txt`), text, 'utf8');
      const lower = text.toLowerCase();
      return { page: p.page, chars: text.length, spec: p.lines.filter(l => MEASURE.test(l)).length, feat: distinctHits(lower, FEATURE_WORDS), units: unitCounts(text) };
    });
    const allUnits = {};
    info.forEach(p => Object.entries(p.units).forEach(([u, n]) => { allUnits[u] = (allUnits[u] ?? 0) + n; }));
    files[key] = {
      brand, file, size: stat.size, mtimeMs: stat.mtimeMs, textDir: path.relative(WORK, outDir),
      pages: pages.length,
      textPages: info.filter(p => p.chars > 40).length,
      specPages: info.filter(p => p.spec >= 8).map(p => p.page),
      featurePages: info.filter(p => p.feat >= 9).map(p => p.page),
      units: allUnits,
    };
    console.log(`scanned  ${key}  ${pages.length}p  ${((Date.now() - started) / 1000).toFixed(1)}s`);
  }
}

fs.writeFileSync(INVENTORY, JSON.stringify({ scannedAt: new Date().toISOString(), files }, null, 2));

console.log('\nbrand/file                                          pages text spec-pages  feature-pages  units');
for (const f of Object.values(files)) {
  console.log(`${`${f.brand}/${f.file}`.slice(0, 50).padEnd(51)} ${String(f.pages).padStart(4)} ${String(f.textPages).padStart(4)}  ${(f.specPages.join(',') || '-').padEnd(10)} ${(f.featurePages.join(',') || '-').padEnd(13)}  ${Object.entries(f.units).map(([u, n]) => `${u}:${n}`).join(' ')}`);
}

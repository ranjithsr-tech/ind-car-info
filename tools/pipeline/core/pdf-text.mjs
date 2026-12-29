// Reads a PDF's text layer page by page. Shared by every extraction approach.
import fs from 'node:fs';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';

/**
 * @returns {Promise<{ pages: { page: number, lines: string[] }[] }>}
 * Lines are rebuilt from text runs sharing a vertical position, ordered left to right;
 * wide gaps become " | " so table columns stay apart. Pages without a text layer give [].
 */
export async function readPdfText(pdfPath) {
  const data = new Uint8Array(fs.readFileSync(pdfPath));
  const doc = await getDocument({ data, useSystemFonts: true, verbosity: 0 }).promise;
  const pages = [];
  try {
    for (let n = 1; n <= doc.numPages; n++) {
      const page = await doc.getPage(n);
      const content = await page.getTextContent();
      const rows = new Map();
      for (const it of content.items) {
        if (!it.str || !it.str.trim()) continue;
        const y = Math.round(it.transform[5] / 3) * 3;
        if (!rows.has(y)) rows.set(y, []);
        rows.get(y).push({ x: it.transform[4], s: it.str });
      }
      const lines = [...rows.entries()]
        .sort((a, b) => b[0] - a[0])
        .map(([, r]) => r.sort((a, b) => a.x - b.x).map(c => c.s).join('  ').replace(/\s{3,}/g, ' | '));
      pages.push({ page: n, lines });
      page.cleanup();
    }
  } finally {
    await doc.destroy();
  }
  return { pages };
}

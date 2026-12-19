// Reads Filterbuy's public size pages (allowed by its robots.txt) and writes
// data/imports/filterbuy.csv in the manual import format.
// Stopgap until the Filterbuy product feed is available through Impact.
//
//   node src/collectors/filterbuy.js && npm run import -- data/imports/filterbuy.csv --source filterbuy
import { writeFileSync } from 'node:fs';
import { SIZES, MEDIA } from '../lib/sizes.js';
import { csvCell, fetchPage, pause } from './common.js';

const PACKS = [4, 6, 12];
const MEDIA_PACKS = [1, 2, 4];

// Next.js streams page data as JSON strings inside self.__next_f.push(...)
const pageData = (html) => [...html.matchAll(/self\.__next_f\.push\((\[.*?\])\)<\/script>/gs)].map((m) => {
  try { return JSON.parse(m[1])[1] ?? ''; } catch { return ''; }
}).join('');

// One block per rating. Filterbuy has changed the order of the fields inside a block
// before, so look each one up by name. The title carries the size people search for;
// "nominalSize" sometimes holds the cut size instead (17x21x1 says 16.5x21x1).
export function products(data, size) {
  const out = new Map();
  for (const block of data.split(/(?="merv-\d+":\{)/).slice(1)) {
    const merv = Number(block.match(/^"merv-(\d+)"/)[1]);
    const table = block.match(/"effectivePricingTable":(\{[^}]+\})/);
    const title = block.match(/"title":"([^"]+)"/)?.[1];
    if (!table || !title?.startsWith(`${size} `) || out.has(merv)) continue;
    out.set(merv, { merv, title, size, table: JSON.parse(table[1]), inStock: block.match(/"inStock":(true|false)/)?.[1] !== 'false' });
  }
  return [...out.values()];
}

async function main() {
  const header = ['id', 'retailer', 'brand', 'title', 'url', 'price', 'shipping', 'pack_count', 'size', 'merv', 'in_stock', 'checked_at'];
  const lines = [header.join(',')];
  for (const size of SIZES) {
    const media = MEDIA[size];
    if (media && !media.filterbuy) continue;
    const url = `https://filterbuy.com/air-filters/${media ? media.filterbuy : size}/`;
    const html = await fetchPage(url);
    if (!html) { console.warn(`${size}: page not available`); await pause(); continue; }
    const found = products(pageData(html), size);
    const checked = new Date().toISOString();
    for (const p of found) {
      for (const q of media ? MEDIA_PACKS : PACKS) {
        const each = p.table[q];
        if (!each) continue;
        lines.push([`filterbuy-${size}-m${p.merv}-${q}`, 'Filterbuy', 'Filterbuy', `${p.title}${media ? ` (${media.actual.split(' x ')[2]} in. deep)` : ''}, ${q}-Pack`, url,
          (Math.round(each * q * 100) / 100).toFixed(2), '0', q, size, p.merv, p.inStock, checked].map(csvCell).join(','));
      }
    }
    console.log(`${size}: ${found.length} ratings`);
    await pause();
  }
  // Guard against a blocked request or a changed page layout wiping out good data.
  if (lines.length - 1 < 100) {
    console.error(`Only ${lines.length - 1} offers found; keeping the previous file.`);
    process.exit(1);
  }
  writeFileSync('data/imports/filterbuy.csv', lines.join('\n') + '\n');
  console.log(`Wrote ${lines.length - 1} offers to data/imports/filterbuy.csv`);
}

if (process.argv[1]?.endsWith('filterbuy.js')) await main();

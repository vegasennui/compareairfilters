// Reads Filterbuy's public size pages (allowed by its robots.txt) and writes
// data/imports/filterbuy.csv in the manual import format.
// Stopgap until the Filterbuy product feed is available through Impact.
//
//   node src/collectors/filterbuy.js && npm run import -- data/imports/filterbuy.csv --source filterbuy
import { writeFileSync } from 'node:fs';
import { SIZES } from '../lib/sizes.js';

const PACKS = [4, 6, 12];
const DELAY_MS = 2000;   // be polite: one page every two seconds
const UA = 'Mozilla/5.0 (compatible; CompareAirFiltersBot/0.1; +https://compareairfilters.com/about/)';

const csvCell = (v) => (/[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v));

function extract(html) {
  // Next.js streams page data as JSON strings inside self.__next_f.push(...)
  const chunks = [...html.matchAll(/self\.__next_f\.push\((\[.*?\])\)<\/script>/gs)].map((m) => {
    try { return JSON.parse(m[1])[1] ?? ''; } catch { return ''; }
  }).join('');
  const re = /"(merv-\d+)":\{"title":"([^"]+)".*?"nominalSize":"([^"]+)".*?"effectivePricingTable":(\{[^}]+\}),"inStock":(true|false)/g;
  return [...chunks.matchAll(re)].map((m) => ({ merv: Number(m[1].slice(5)), title: m[2], size: m[3], table: JSON.parse(m[4]), inStock: m[5] === 'true' }));
}

const header = ['id', 'retailer', 'brand', 'title', 'url', 'price', 'shipping', 'pack_count', 'size', 'merv', 'in_stock', 'checked_at'];
const lines = [header.join(',')];
for (const size of SIZES) {
  const url = `https://filterbuy.com/air-filters/${size}/`;
  const res = await fetch(url, { headers: { 'user-agent': UA } });
  if (!res.ok) { console.warn(`${size}: HTTP ${res.status}`); continue; }
  const products = extract(await res.text()).filter((p) => p.size === size);
  const checked = new Date().toISOString();
  for (const p of products) {
    for (const q of PACKS) {
      const each = p.table[q];
      if (!each) continue;
      lines.push([`filterbuy-${size}-m${p.merv}-${q}`, 'Filterbuy', 'Filterbuy', `${p.title}, ${q}-Pack`, url,
        (Math.round(each * q * 100) / 100).toFixed(2), '0', q, size, p.merv, p.inStock, checked].map(csvCell).join(','));
    }
  }
  console.log(`${size}: ${products.length} ratings`);
  await new Promise((r) => setTimeout(r, DELAY_MS));
}
// Guard against a blocked request or a changed page layout wiping out good data.
if (lines.length - 1 < 100) {
  console.error(`Only ${lines.length - 1} offers found; keeping the previous file.`);
  process.exit(1);
}
writeFileSync('data/imports/filterbuy.csv', lines.join('\n') + '\n');
console.log(`Wrote ${lines.length - 1} offers to data/imports/filterbuy.csv`);

// Import a price feed into data/offers/<source>.json.
//
//   node src/import.js <file.csv> --format manual|impact|cj|awin --source filterbuy
//        [--retailer "Filterbuy"]   override the store name for every row
//
// Only rows that look like HVAC filters are kept. The site build decides
// later which offers are fresh and complete enough to publish.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { parseCsv } from './lib/csv.js';
import { FORMATS, mapRow, unmappedFields } from './importers/formats.js';
import { normaliseSize } from './lib/sizes.js';

const args = process.argv.slice(2);
const file = args.find((a) => !a.startsWith('--') && !args[args.indexOf(a) - 1]?.startsWith('--'));
const opt = (name) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : undefined; };
const format = opt('format') ?? 'manual';
const source = opt('source');
const retailer = opt('retailer');

if (!file || !source || !FORMATS[format]) {
  console.error('Usage: node src/import.js <file.csv> --format manual|impact|cj|awin --source <name> [--retailer <name>]');
  process.exit(1);
}

const rows = parseCsv(readFileSync(file, 'utf8'));
if (!rows.length) { console.error('No rows found.'); process.exit(1); }

const required = ['title', 'url', 'price', ...(retailer ? [] : ['retailer'])];
const missing = unmappedFields(Object.keys(rows[0]), format);
const missingRequired = missing.filter((f) => required.includes(f));
if (missingRequired.length) {
  console.error(`Required columns not found: ${missingRequired.join(', ')}. Headers in file: ${Object.keys(rows[0]).join(', ')}`);
  process.exit(1);
}
const optional = missing.filter((f) => !required.includes(f) && f !== 'id');
if (optional.length) console.log(`Optional columns not in this file: ${optional.join(', ')}`);

const importedAt = new Date().toISOString();
const offers = [];
let skipped = 0;
for (const row of rows) {
  const raw = mapRow(row, format);
  if (retailer) raw.retailer = retailer;
  raw.checkedAt ??= importedAt;     // network feeds are as fresh as the download
  raw.source = `${format}:${source}`;
  if (!normaliseSize(raw.size ?? raw.title ?? '')) { skipped++; continue; }
  offers.push(raw);
}

mkdirSync('data/offers', { recursive: true });
const out = `data/offers/${source}.json`;
writeFileSync(out, JSON.stringify({ source, format, importedAt, offers }, null, 2));
console.log(`Saved ${offers.length} offers to ${out} (${skipped} rows skipped: no filter size in title).`);

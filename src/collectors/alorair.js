// Reads the AlorAir crawl space store's public product list (one request a day; its
// robots.txt allows product pages and this list) and saves the prices of the models in
// src/dehumidifier-specs.js to data/dehumidifier-prices.json.
//
//   node src/collectors/alorair.js
import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { ALORAIR } from '../dehumidifier-specs.js';
import { fetchPage } from './common.js';

const LIST = 'https://aloraircrawlspace.com/products.json?limit=250';
export const PRICE_FILE = 'data/dehumidifier-prices.json';

// { id: { price, inStock } } for the models we know. Prices no real dehumidifier would
// have (a deposit, a typo) are left out, so the page says nothing rather than mislead.
export function pickPrices(products, models = ALORAIR) {
  const byHandle = new Map(products.map((p) => [p.handle, p]));
  const out = {};
  for (const m of models) {
    const v = byHandle.get(m.handle)?.variants?.[0];
    const price = Number(v?.price);
    if (price >= 150 && price <= 5000) out[m.id] = { price, inStock: Boolean(v.available) };
  }
  return out;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const text = await fetchPage(LIST);
  let products = [];
  try { products = JSON.parse(text ?? '').products ?? []; } catch { console.warn('Not JSON (probably a bot check).'); }
  const prices = pickPrices(products);
  const missing = ALORAIR.filter((m) => !prices[m.id]).map((m) => m.id);
  if (missing.length) console.warn(`No usable price for: ${missing.join(', ')}`);
  // Most models missing means the page changed or we were turned away: keep the old file.
  if (missing.length > ALORAIR.length / 2) process.exit(1);
  writeFileSync(PRICE_FILE, `${JSON.stringify({ checkedAt: new Date().toISOString(), prices }, null, 1)}\n`);
  console.log(`AlorAir: ${Object.keys(prices).length} prices`);
}

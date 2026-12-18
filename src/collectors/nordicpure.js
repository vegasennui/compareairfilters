// Reads Nordic Pure's public, read-only WooCommerce Store API (its robots.txt
// allows the whole site) and writes data/imports/nordicpure.csv in the manual
// import format. Nordic Pure ships free to the contiguous US on every order.
//
//   node src/collectors/nordicpure.js && npm run import -- data/imports/nordicpure.csv --source nordicpure
import { writeFileSync } from 'node:fs';
import { SIZES } from '../lib/sizes.js';
import { csvCell, fetchPage, pause } from './common.js';

const API = 'https://www.nordicpure.com/wp-json/wc/store/v1/products';
// Same ratings and packs we show for other stores, so the tables stay readable.
const MERVS = [8, 10, 11, 12, 13];
const PACKS = [4, 6, 12];

async function getJson(url) {
  const text = await fetchPage(url);
  await pause();
  if (!text) return null;
  // A web page instead of JSON means the store is checking for bots: stop there.
  try { return JSON.parse(text); } catch { console.warn(`Not JSON (probably a bot check): ${url.slice(0, 80)}`); return null; }
}

const attr = (v, name) => v.attributes?.find((a) => a.name.startsWith(name))?.value;

// The parent product lists each variation's MERV and pack as slugs. Keep plain
// pleated ones ("merv-8", not "merv-8-carbon" or "merv-8-tru-mini-pleat").
export function wantedVariations(parent) {
  const out = new Map();
  for (const v of parent.variations ?? []) {
    const m = String(attr(v, 'MERV') ?? '').match(/^merv-(\d+)$/);
    const pack = Number(attr(v, 'Number Per Box'));
    if (m && MERVS.includes(Number(m[1])) && PACKS.includes(pack)) out.set(v.id, { merv: Number(m[1]), pack });
  }
  return out;
}

// Join those with the priced variation records.
export function pickVariants(wanted, priced) {
  const out = [];
  for (const v of priced) {
    const w = wanted.get(v.id);
    const price = Number(v.prices?.price) / 10 ** (v.prices?.currency_minor_unit ?? 2);
    if (!w || !price) continue;
    out.push({ id: v.id, ...w, price, inStock: Boolean(v.is_in_stock && v.is_purchasable), url: v.permalink });
  }
  return out.sort((a, b) => a.merv - b.merv || a.pack - b.pack);
}

const header = ['id', 'retailer', 'brand', 'title', 'url', 'price', 'shipping', 'pack_count', 'size', 'merv', 'in_stock', 'checked_at'];

async function main() {
  const lines = [header.join(',')];
  // One request finds every size's product; slugs look like "16x25x1-air-filter".
  const parents = [];
  for (let i = 0; i < SIZES.length; i += 25) {
    const slugs = SIZES.slice(i, i + 25).map((s) => `${s}-air-filter`).join(',');
    parents.push(...((await getJson(`${API}?slug=${slugs}&per_page=100`)) ?? []));
  }
  if (!parents.length) {
    console.error('No products came back; keeping the previous file.');
    process.exit(1);
  }
  for (const size of SIZES) {
    const parent = parents.find((p) => p.slug === `${size}-air-filter`);
    if (!parent) { console.log(`${size}: not sold`); continue; }
    const wanted = wantedVariations(parent);
    if (!wanted.size) { console.log(`${size}: no plain pleated packs`); continue; }
    const priced = (await getJson(`${API}?type=variation&include=${[...wanted.keys()].join(',')}&per_page=100`)) ?? [];
    const checked = new Date().toISOString();
    const picked = pickVariants(wanted, priced);
    for (const v of picked) {
      lines.push([`nordicpure-${v.id}`, 'Nordic Pure', 'Nordic Pure', `${size} Nordic Pure Pleated Air Filter, MERV ${v.merv}, ${v.pack}-Pack`,
        v.url, v.price.toFixed(2), '0', v.pack, size, v.merv, v.inStock, checked].map(csvCell).join(','));
    }
    console.log(`${size}: ${picked.length} offers`);
  }
  if (lines.length - 1 < 50) {
    console.error(`Only ${lines.length - 1} offers found; keeping the previous file.`);
    process.exit(1);
  }
  writeFileSync('data/imports/nordicpure.csv', lines.join('\n') + '\n');
  console.log(`Wrote ${lines.length - 1} offers to data/imports/nordicpure.csv`);
}

if (process.argv[1]?.endsWith('nordicpure.js')) await main();

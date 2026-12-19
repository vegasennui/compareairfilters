// Reads DiscountFilters.com's public size and product pages (not disallowed by
// its robots.txt) and writes data/imports/discountfilters.csv in the manual
// import format. One request per size: the size page embeds every filtration
// level and pack size with its current price (a few sizes need one more
// request, for a product page that does the same).
//
//   node src/collectors/discountfilters.js && npm run import -- data/imports/discountfilters.csv --source discountfilters
import { writeFileSync } from 'node:fs';
import { SIZES, MEDIA, normaliseSize } from '../lib/sizes.js';
import { csvCell, fetchPage, pause } from './common.js';

const BASE = 'https://www.discountfilters.com/furnace-air-filters';
// Stated on every product page: orders under $70 ship for $5.99.
const FREE_SHIPPING_FROM = 70;
const SHIPPING = 5.99;

// JSON-LD blocks on a page, parsed.
function jsonLd(html) {
  return [...html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/g)]
    .map((m) => { try { return JSON.parse(m[1]); } catch { return null; } })
    .filter(Boolean);
}

// Product links on a size page, with the MERV each one states.
export function productsOnSizePage(html) {
  for (const block of jsonLd(html)) {
    const page = (block['@graph'] ?? []).find((n) => n['@type'] === 'CollectionPage');
    const items = page?.mainEntity?.itemListElement;
    if (!items) continue;
    return items.map((p) => ({
      url: p.url,
      name: p.name,
      merv: Number((p.additionalProperty ?? []).find((a) => a.name === 'MERV')?.value) || null,
    }));
  }
  return [];
}

// Each product page embeds a record per variant ({"id":"…","sku":"…","qty":…}).
// Walk the page for those objects, respecting strings so braces in text are safe.
export function variantsOnProductPage(html) {
  const out = new Map();
  let from = 0;
  for (;;) {
    const start = html.indexOf('{"id":"', from);
    if (start < 0) break;
    let depth = 0, end = start, inString = false;
    for (; end < html.length; end++) {
      const c = html[end];
      if (inString) { if (c === '\\') end++; else if (c === '"') inString = false; continue; }
      if (c === '"') inString = true;
      else if (c === '{') depth++;
      else if (c === '}' && --depth === 0) break;
    }
    from = end + 1;
    let o;
    try { o = JSON.parse(html.slice(start, end + 1)); } catch { continue; }
    if (!o.sku || !o.qty || !o.display_price || !o.url) continue;
    out.set(o.sku, o);
  }
  return [...out.values()];
}

const header = ['id', 'retailer', 'brand', 'title', 'url', 'price', 'shipping', 'pack_count', 'size', 'merv', 'in_stock', 'checked_at'];

export function rowsFor(size, variants, checked) {
  const rows = [];
  for (const v of variants) {
    const vSize = normaliseSize(`${v.dim_x}x${v.dim_y}x${v.dim_z}`);
    const merv = Number(v.merv);
    if (vSize !== size || !merv || v.permanently_inactive) continue;
    const price = Number(v.display_price);
    const qty = Number(v.qty);
    if (!price || !qty) continue;
    rows.push([
      `discountfilters-${v.sku}`, 'Discount Filters', v.mfg_name || 'AIRx',
      `${v.title}, MERV ${merv}`, v.url.replace(/\\\//g, '/'),
      price.toFixed(2), price >= FREE_SHIPPING_FROM ? '0' : SHIPPING.toFixed(2),
      qty, size, merv, v.available !== false && v.availability !== 'unavailable', checked,
    ]);
  }
  return rows;
}

// 5-inch filters: one product page lists every brand's version. Keep the Honeywell
// style only (the store files some of these as 4 inches deep, so match the part number).
export function mediaRows(size, variants, checked) {
  const { part } = MEDIA[size];
  const mine = variants.filter((v) => v.title.includes(`Honeywell ${part}`)).map((v) => {
    const [dim_x, dim_y, dim_z] = size.split('x');
    return { ...v, dim_x, dim_y, dim_z };
  });
  return rowsFor(size, mine, checked);
}

async function main() {
  const lines = [header.join(',')];
  for (const size of SIZES) {
    if (MEDIA[size]) {
      const page = await fetchPage(`${BASE}/${MEDIA[size].discountfilters}/`);
      await pause();
      const rows = page ? mediaRows(size, variantsOnProductPage(page), new Date().toISOString()) : [];
      for (const r of rows) lines.push(r.map(csvCell).join(','));
      console.log(`${size}: ${rows.length} offers`);
      continue;
    }
    const sizePage = await fetchPage(`${BASE}/${size}/`);
    await pause();
    if (!sizePage) { console.log(`${size}: no size page`); continue; }
    // Most size pages embed every variant. Others only link a product, whose
    // page lists every filtration level and pack size for that size.
    let rows = rowsFor(size, variantsOnProductPage(sizePage), new Date().toISOString());
    if (!rows.length) {
      const product = productsOnSizePage(sizePage).find((p) => p.merv >= 8 && p.merv <= 13);
      if (!product) { console.log(`${size}: no pleated filters listed`); continue; }
      const page = await fetchPage(product.url);
      await pause();
      if (!page) { console.log(`${size}: product page failed`); continue; }
      rows = rowsFor(size, variantsOnProductPage(page), new Date().toISOString());
    }
    for (const r of rows) lines.push(r.map(csvCell).join(','));
    console.log(`${size}: ${rows.length} offers`);
  }
  if (lines.length - 1 < 50) {
    console.error(`Only ${lines.length - 1} offers found; keeping the previous file.`);
    process.exit(1);
  }
  writeFileSync('data/imports/discountfilters.csv', lines.join('\n') + '\n');
  console.log(`Wrote ${lines.length - 1} offers to data/imports/discountfilters.csv`);
}

if (process.argv[1]?.endsWith('discountfilters.js')) await main();

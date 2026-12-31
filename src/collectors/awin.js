// Reads an approved store's product feed from Awin, for stores that share prices that way
// and don't want their pages read by software. Needs one secret, kept in GitHub's repository
// secrets and never printed: AWIN_FEED_KEY. It can be the data feed key itself or a whole link
// from Awin's Create-a-Feed page: the "Feed List Download" link at the top is the easiest.
// That page shows the key in plain sight, so don't print or screenshot it.
//
//   node src/collectors/awin.js 73760                     show what FiltersFast sends; saves nothing
//   node src/collectors/awin.js 73760 --out <file.csv>    write the usable packs in the manual import format
//   node src/collectors/awin.js 73760 --cabinet           save the part numbers in src/cabinet.js for the size pages
//
// Formats: help.awin.com, "Downloading a list of your product feeds" (read Dec 30, 2026).
import { writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { pathToFileURL } from 'node:url';
import { parseCsv } from '../lib/csv.js';
import { parsePackCount, parseRating, rankOffers, ratingGroup } from '../lib/offers.js';
import { loadOffers } from '../lib/pipeline.js';
import { MEDIA, SIZES, normaliseSize } from '../lib/sizes.js';
import { mapRow } from '../importers/formats.js';
import { CABINET, CABINET_FILE, pickCabinet } from '../cabinet.js';
import { UA, csvCell, pause } from './common.js';

export const PUBLISHER = '3192389';

// `freeOver`: orders above this ship free to the 48 contiguous states. FiltersFast doesn't
// publish what smaller orders cost to ship, so a smaller pack has no delivered price and is
// left out; otherwise it would look cheaper than stores whose shipping we do count.
export const STORES = {
  73760: { retailer: 'FiltersFast', freeOver: 99 },
};

export function feedKey(text) {
  const t = String(text ?? '').trim();
  const key = (t.match(/apikey\/([^/?#\s]+)/i) ?? t.match(/\/publisher\/\d+\/([^/?#\s]+)\/\d+\/feedList/i))?.[1] ?? t;
  return /^[A-Za-z0-9_-]{8,}$/.test(key) ? key : null;
}

// Rows of Awin's feed list for one store, newest first. Only feeds of programs we've joined.
export function feedsFor(listCsv, advertiser) {
  return parseCsv(listCsv)
    .filter((r) => r['Advertiser ID'] === String(advertiser) && /^(active|joined)$/i.test(r['Membership Status']))
    .map((r) => ({
      id: r['Feed ID'], name: r['Feed Name'], format: r['Datafeed Format'] || 'Awin', products: Number(r['No of products']) || 0,
      imported: awinTime(r['Last Imported']), checked: awinTime(r['Last Checked']), url: r.URL,
    }))
    .sort((a, b) => (b.imported ?? 0) - (a.imported ?? 0));
}

// "2026-11-02 14:11:53". Awin doesn't name the time zone; UTC is at most an hour out for the UK.
function awinTime(text) {
  const d = new Date(`${String(text ?? '').trim().replace(' ', 'T')}Z`);
  return Number.isNaN(d.getTime()) ? null : d;
}

const NOT_HVAC = /humidifier|purifier|vacuum|water|pool|spa\b|refrigerator|range hood|washable|permanent|reusable|electrostatic|grille|frame only|media pad|media roll|cut[- ]to[- ]fit|sample/i;
const HVAC = /furnace|air filter|a\/?c\b|hvac|air condition|merv|mpr|fpr|pleated/i;

// Three cabinet styles share each 5-inch size and don't fit each other. We price only the
// Honeywell style: its part number, or one it replaces, must be named, and no other style's.
const OTHER_STYLES = /trion|air bear|255649|259112|266649|goodman|amana|m[128]-?1056|\bmu-?\d{4}|p102|aprilaire|space-?gard|electro-?air|ultravation|five seasons|coleman|generalaire|skuttle/i;
export function honeywellStyle(row, size) {
  const name = `${row.product_name ?? ''} ${row.mpn ?? ''} ${row.merchant_product_id ?? ''}`;
  if (OTHER_STYLES.test(name)) return false;
  const parts = [MEDIA[size].part, ...MEDIA[size].fits.match(/\b(?:FC100A\d+|X\d{4}|FILXXCAR\d+)\b/g)];
  const text = `${name} ${row.keywords ?? ''}`.toUpperCase();
  return parts.some((p) => text.includes(p)) || (/FFC\d+HON/i.test(name) && String(row.description).toUpperCase().includes(MEDIA[size].part));
}

// One feed row to { offer }, or { skip: reason }. A pack whose only problem is unknown
// shipping comes back with both, so the check can compare it with other stores.
export function toOffer(row, store, checkedAt) {
  const raw = mapRow(row, 'awin');
  const title = raw.title ?? '';
  if (NOT_HVAC.test(title) || !HVAC.test(title)) return { skip: 'not a furnace or AC filter' };
  const size = normaliseSize(title);
  if (!size) return { skip: 'no size in the name' };
  // 15.5x24.5x1 may be an exact cut, not a 16x25x1 with its actual size printed.
  if (/\d\.\d+["”\s]*(?:in\.?)?\s*[x×]|[x×]\s*\d+\.\d/i.test(title)) return { skip: 'exact (decimal) size' };
  if (!SIZES.includes(size)) return { skip: 'size without a page' };
  if (MEDIA[size] && !honeywellStyle(row, size)) return { skip: '5-inch style not confirmed' };
  if (!parseRating(title)) return { skip: 'no rating in the name' };
  // The brand name follows part numbers, and "213 Filters Fast®" is not a 213-pack.
  const pack = parsePackCount(title.replace(/filters\s*fast\s*®?/gi, 'FF '));
  if (!pack) return { skip: 'no pack count in the name' };
  if (row.currency && row.currency !== 'USD') return { skip: 'not in US dollars' };
  // Seen in FiltersFast's feed: instock, soldout, backorder, cancelled. Only take a clear yes.
  if (!/^(1|yes|true|in ?_?stock|available)$/i.test(raw.inStock ?? '')) return { skip: `stock: ${raw.inStock || 'not given'}` };
  const price = Number(raw.price);
  if (!(price > 0)) return { skip: 'no price' };
  const given = Number(raw.shipping);
  const shipping = price > store.freeOver ? 0 : given > 0 ? given : null;
  const rating = parseRating(title);
  const offer = {
    id: `awin-${raw.id}`, retailer: store.retailer, brand: raw.brand ?? '', title, url: raw.url, affiliate_url: raw.affiliateUrl ?? '',
    price, shipping, pack_count: pack, size, merv: rating.system === 'MERV' ? rating.value : '',
    in_stock: 'true', checked_at: checkedAt.toISOString(),
  };
  return shipping === null ? { offer, skip: `shipping not published ($${store.freeOver} or less)` } : { offer };
}

export function toCsv(offers) {
  const cols = Object.keys(offers[0]);
  return [cols.join(','), ...offers.map((o) => cols.map((c) => csvCell(o[c])).join(','))].join('\n') + '\n';
}

// Errors never include the address, because the key is part of it.
async function download(url, what) {
  if (!/(^|\.)awin\.com$/.test(new URL(url).hostname)) throw new Error(`${what}: the link isn't on awin.com`);
  for (let attempt = 1; ; attempt++) {
    let problem;
    try {
      const res = await fetch(url, { headers: { 'user-agent': UA }, signal: AbortSignal.timeout(180000) });
      if (res.ok) {
        const data = Buffer.from(await res.arrayBuffer());
        return (data[0] === 0x1f && data[1] === 0x8b ? gunzipSync(data) : data).toString('utf8');
      }
      problem = `HTTP ${res.status}`;
      if (res.status < 500 && res.status !== 429) attempt = 2; // asking again won't help
    } catch (e) { problem = e.name; }
    if (attempt >= 2) throw new Error(`${what}: Awin answered ${problem}`);
    await pause(60000);
  }
}

export async function readFeeds(advertiser, secret = process.env.AWIN_FEED_KEY) {
  const key = feedKey(secret);
  if (!key) throw new Error('AWIN_FEED_KEY is not set, or is not a feed key or Create-a-Feed link');
  if (process.env.GITHUB_ACTIONS) console.log(`::add-mask::${key}`); // hides the key if the secret is a whole link
  const list = await download(`https://ui.awin.com/productdata-darwin-download/publisher/${PUBLISHER}/${key}/1/feedList`, 'Feed list');
  const feeds = feedsFor(list, advertiser);
  if (!feeds.length) throw new Error(`Awin lists no feed we can use from advertiser ${advertiser}`);
  for (const f of feeds) {
    await pause(5000);
    f.rows = parseCsv(await download(f.url, `Feed ${f.id}`));
  }
  return feeds;
}

// The feed's prices are as fresh as Awin's last look at the store's file. A file the store
// hasn't changed in a week is more likely forgotten than right, so it isn't used.
const MAX_FILE_AGE_DAYS = 7;
export function usable(feeds, store, now = new Date()) {
  const offers = new Map();
  const skipped = {};
  const skip = (why, n = 1) => { skipped[why] = (skipped[why] ?? 0) + n; };
  for (const f of feeds) {
    if (!f.imported || (now - f.imported) / 864e5 > MAX_FILE_AGE_DAYS) { skip('feed file older than a week', f.rows.length); continue; }
    const checkedAt = new Date(Math.min(now, Math.max(f.imported, f.checked ?? 0)));
    for (const row of f.rows) {
      const { offer, skip: why } = toOffer(row, store, checkedAt);
      if (why) skip(why);
      else if (offers.has(offer.id)) skip('listed twice');
      else offers.set(offer.id, offer);
    }
  }
  return { offers: [...offers.values()], skipped };
}

// The part numbers in src/cabinet.js, or null when the store's file is old or names none of them.
export function cabinetData(feeds, now = new Date()) {
  const fresh = feeds.filter((f) => f.imported && (now - f.imported) / 864e5 <= MAX_FILE_AGE_DAYS);
  const offers = pickCabinet(fresh.flatMap((f) => f.rows));
  if (!Object.keys(offers).length) return null;
  const checkedAt = new Date(Math.min(now, ...fresh.map((f) => Math.max(f.imported, f.checked ?? 0))));
  return { checkedAt: checkedAt.toISOString(), offers };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const advertiser = process.argv[2];
  const store = STORES[advertiser];
  if (!store) { console.error(`Unknown store. Known Awin numbers: ${Object.keys(STORES).join(', ')}`); process.exit(1); }
  const out = process.argv.includes('--out') ? process.argv[process.argv.indexOf('--out') + 1] : null;
  try {
    const feeds = await readFeeds(advertiser);
    const cabinet = cabinetData(feeds);
    const wanted = Object.entries(CABINET).flatMap(([size, c]) => c.parts.map((p) => `${size}|${p}`));
    const missing = wanted.filter((k) => !cabinet?.offers[k]);
    console.log(`Cabinet part numbers: ${wanted.length - missing.length} of ${wanted.length} found`);
    for (const [k, o] of Object.entries(cabinet?.offers ?? {})) console.log(`  ${k} | ${o.price} | ${o.pack}-pack | MERV ${o.merv} | ${o.title}`);
    if (missing.length) console.log(`  not found: ${missing.join(', ')}`);
    if (process.argv.includes('--cabinet')) {
      if (!cabinet) throw new Error('No cabinet filters found, so the saved prices were kept');
      writeFileSync(CABINET_FILE, `${JSON.stringify(cabinet, null, 1)}\n`);
      process.exit(0);
    }
    const { offers, skipped } = usable(feeds, store);
    for (const f of feeds) console.log(`Feed ${f.id} "${f.name}" (${f.format}): ${f.rows.length} rows read, ${f.products} listed, updated ${f.imported?.toISOString()}, checked ${f.checked?.toISOString()}`);
    console.log(`${offers.length} usable packs in ${new Set(offers.map((o) => o.size)).size} sizes`);
    for (const [why, n] of Object.entries(skipped).sort((a, b) => b[1] - a[1])) console.log(`  left out ${n}: ${why}`);
    if (out) {
      if (!offers.length) throw new Error('No usable packs, so nothing was written');
      writeFileSync(out, toCsv(offers));
      console.log(`Wrote ${out}`);
    } else {
      // Every row in a size we have a page for, or with no size at all but a plain depth.
      const { published } = loadOffers();
      const rows = feeds.flatMap((f) => f.rows);
      console.log('\nRows in our sizes: size | per filter | our cheapest in that rating group | pack price | stock | name | result');
      for (const r of rows) {
        const size = normaliseSize(r.product_name ?? '');
        if (!SIZES.includes(size) || NOT_HVAC.test(r.product_name)) continue;
        const { offer, skip: why } = toOffer(r, store, new Date());
        const rating = parseRating(r.product_name);
        const best = rating && rankOffers(published.filter((o) => o.size === size && ratingGroup(o.rating) === ratingGroup(rating)))[0];
        const each = offer ? offer.price / offer.pack_count : null;
        console.log(`  ${size} | ${each ? each.toFixed(2) : '-'} | ${best ? `${best.perFilter} ${best.retailer} ${best.packCount}-pack` : '-'} | ${r.search_price} | ${r.stock_status} | ${r.product_name} | ${why ?? 'USED'}`);
      }
      console.log('\nEvery listing that names one of our cabinet part numbers: price | stock | name | description');
      for (const r of rows) {
        const spec = CABINET[normaliseSize(r.product_name ?? '')];
        if (spec?.match.test(r.product_name) && spec.parts.some((p) => r.product_name.includes(p))) console.log(`  ${r.search_price} | ${r.stock_status} | ${r.product_name} | ${String(r.description).replace(/<[^>]+>|\s+/g, ' ').slice(0, 400)}`);
      }
      console.log('\nFurnace filters with a depth but no size:');
      for (const r of rows) {
        if (/^\s*\d(?:\s*(?:"|”|in\b|inch))/i.test(r.product_name) && !normaliseSize(r.product_name)) console.log(`  ${r.search_price} | ${r.stock_status} | ${r.product_name} | ${r.merchant_deep_link}`);
      }
    }
  } catch (e) { console.error(e.message); process.exit(1); }
}

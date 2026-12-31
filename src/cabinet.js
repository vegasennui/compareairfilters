// Filters for cabinet brands our compared stores don't cover, by part number, from
// FiltersFast's Awin feed. They sit apart from the ranked prices: FiltersFast doesn't publish
// what orders of $99 or less cost to ship (it says the charge shows at checkout), so each row
// is priced as the smallest order that ships free. FiltersFast also asked us not to show one
// pack price as if it covered every size, so only listings that name their size are used.
import { existsSync, readFileSync } from 'node:fs';
import { storeLink } from './affiliates.js';
import { esc, money, timeAgo } from './lib/html.js';
import { MAX_AGE_HOURS, parsePackCount, parseRating } from './lib/offers.js';
import { normaliseSize } from './lib/sizes.js';

export const CABINET_FILE = 'data/cabinet-filters.json';
export const FREE_OVER = 99;
const STORE = 'FiltersFast';

const trion = (end) => ({ name: 'Trion Air Bear', match: /trion|air bear/i, parts: [`255649-${end}`, `259112-${end}`, `266649-${end}`] });
const aprilaire = (...parts) => ({ name: 'AprilAire', match: /aprilaire/i, parts });
export const CABINET = {
  '16x25x4': aprilaire('410', '413'),
  '20x25x4': aprilaire('210', '213'),
  '16x25x5': trion('105'),
  '20x20x5': trion('103'),
  '20x25x5': trion('102'),
};

// The brand name follows part numbers, and "213 Filters Fast®" is not a 213-pack.
const packOf = (title) => parsePackCount(title.replace(/filters\s*fast\s*®?/gi, 'FF '));

// One feed row: null if it isn't one of our part numbers, else { key, offer } or { key, skip: reason }.
export function cabinetRow(r) {
  const title = String(r.product_name ?? '');
  const size = normaliseSize(title);
  const spec = CABINET[size];
  const part = spec?.match.test(title) && spec.parts.find((p) => new RegExp(`(?<![\\w-])${p}(?![\\w-])`).test(title));
  if (!part) return null;
  const key = `${size}|${part}`;
  const rating = parseRating(title), pack = packOf(title), price = Number(r.search_price), url = r.aw_deep_link ?? '';
  const skip = rating?.system !== 'MERV' ? 'no MERV in the name'
    : !pack ? 'no pack count in the name'
    : !(price > 0) ? 'no price'
    : r.currency !== 'USD' ? `not in US dollars (${r.currency || 'blank'})`
    : !/^in ?_?stock$/i.test(r.stock_status ?? '') ? `stock: ${r.stock_status || 'not given'}`
    : !/^https:\/\/www\.awin1\.com\//.test(url) ? `not a tracking link (${url.slice(0, 30) || 'blank'})` : null;
  return skip ? { key, skip } : { key, offer: { title, price, pack, merv: rating.value, url } };
}

// { 'size|part': { title, price, pack, merv, url } }, the cheapest per filter for each part.
export function pickCabinet(rows) {
  const out = {};
  for (const r of rows) {
    const { key, offer } = cabinetRow(r) ?? {};
    if (offer && !(out[key] && out[key].price / out[key].pack <= offer.price / offer.pack)) out[key] = offer;
  }
  return out;
}

export const loadCabinet = () => (existsSync(CABINET_FILE) ? JSON.parse(readFileSync(CABINET_FILE, 'utf8')) : null);

export function cabinetSection(size, saved, now = new Date()) {
  const spec = CABINET[size];
  if (!spec || !saved || (now - new Date(saved.checkedAt)) / 36e5 > MAX_AGE_HOURS) return '';
  const rows = spec.parts.map((part) => ({ part, ...saved.offers[`${size}|${part}`] })).filter((o) => o.price);
  if (!rows.length) return '';
  const row = (o) => {
    const packs = Math.floor(FREE_OVER / o.price) + 1; // the smallest order over $99
    return `<tr><td><b>${esc(o.part)}</b> <span class="muted">MERV ${o.merv}</span><br>${esc(o.title)}</td>
      <td><b>${money(o.price / o.pack)}</b></td>
      <td>${packs} pack${packs === 1 ? '' : 's'}, ${money(packs * o.price)}<br><span class="muted">${packs * o.pack} filters</span></td>
      <td><a class="btn btn-small" href="${esc(storeLink({ retailer: STORE, url: o.url, affiliate: true }))}" data-store="${STORE}" rel="sponsored nofollow noopener" target="_blank">View at ${STORE}</a></td></tr>`;
  };
  return `<section class="wrap section" data-checked="${esc(saved.checkedAt)}">
  <h2>${size} filters for ${spec.name} cabinets</h2>
  <p>If your old filter carries one of these part numbers, match it. These are ${STORE} prices, checked ${timeAgo(saved.checkedAt)}. We don't compare other stores for them yet.</p>
  <div class="table-wrap"><table class="simple">
    <thead><tr><th>Part number</th><th>Per filter</th><th>Smallest order with free shipping</th><th><span class="sr-only">Link</span></th></tr></thead>
    <tbody>${rows.map(row).join('')}</tbody>
  </table></div>
  <p class="hint">${STORE} ships qualifying orders over $${FREE_OVER} free in the lower 48 states. Smaller orders cost extra to ship, and the charge shows at checkout. We may earn a commission from these links. <a href="/disclosure/">Disclosure</a></p>
</section>`;
}

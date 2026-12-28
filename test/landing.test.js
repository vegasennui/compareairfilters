import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SIZES, POPULAR, MEDIA, typicalActual, parseSize } from '../src/lib/sizes.js';
import { matchStores, storeVsPage, mervHubPage, priceSummary, pricesCsv, costPage, sizeChartPage, scalesPage, directionPage } from '../src/landing.js';
import { sizePage, sizeInsights } from '../src/pages.js';
import { sizeSvg } from '../src/lib/drawing.js';
import { page } from '../src/lib/html.js';
import { products } from '../src/collectors/filterbuy.js';
import { mediaRows } from '../src/collectors/discountfilters.js';
import { wantedVariations } from '../src/collectors/nordicpure.js';

const at = new Date().toISOString();
const offer = (size, retailer, merv, perFilter, packCount = 6) => ({
  id: `${retailer}-${size}-${merv}-${packCount}`, size, retailer, title: `${size} MERV ${merv}, ${packCount}-Pack`, url: 'https://shop.example/', inStock: true,
  rating: { system: 'MERV', value: merv }, perFilter, price: perFilter * packCount, packCount, shipping: 0, checkedAt: at,
});
const opts = { sample: false };

test('size list has no repeats, smaller side first, and 5-inch sizes carry their real dimensions', () => {
  assert.equal(new Set(SIZES).size, SIZES.length);
  for (const s of SIZES) { const { w, h } = parseSize(s); assert.ok(w <= h, s); }
  assert.ok(POPULAR.every((s) => SIZES.includes(s)));
  for (const s of SIZES.filter((x) => x.endsWith('x5'))) assert.match(typicalActual(s), /4-3\/8$/, s);
  assert.deepEqual(Object.keys(MEDIA).sort(), SIZES.filter((x) => x.endsWith('x5')).sort());
});

test('Filterbuy prices are read whatever order the fields come in', () => {
  const tableFirst = '"merv-8":{"effectivePricingTable":{"4":8.99,"12":5.99},"autoDeliveryEffectivePricingTable":{"4":1},"title":"16x25x1 MERV 8 Pleated Air Filter","nominalSize":"16x25x1","inStock":true}';
  const titleFirst = '"merv-13":{"title":"16x25x1 MERV 13 Pleated Air Filter","nominalSize":"15.5x25x1","effectivePricingTable":{"4":12.5},"inStock":false}';
  const other = '"merv-11":{"title":"16x25x10 MERV 11 Air Filter","effectivePricingTable":{"4":1},"inStock":true}';
  const found = products(`x,${tableFirst},${titleFirst},${other}`, '16x25x1');
  assert.deepEqual(found.map((p) => [p.merv, p.table[4], p.inStock]), [[8, 8.99, true], [13, 12.5, false]]);
});

test('5-inch collectors keep only the Honeywell style', () => {
  const v = (title) => ({ id: title, sku: title, qty: '2', title, url: 'https://shop.example/', display_price: '70.95', merv: '8', dim_x: '16', dim_y: '25', dim_z: '4', available: true, mfg_name: 'AIRx' });
  const rows = mediaRows('16x25x5', [v('16x25x5 Honeywell FC100A1029 Replacement - MERV 8, 2 pack'), v('16x25x5 Air Bear 255649-105 Replacement - MERV 8, 2-Pack'), v('16x25x5 Goodman / Amana M1-1056 - MERV 8, 2-Pack')], at);
  assert.equal(rows.length, 1);
  assert.match(rows[0].join(','), /FC100A1029/);
  assert.ok(rows[0].includes('16x25x5'));
  const parent = { variations: [1, 2, 4, 6].map((pack) => ({ id: pack, attributes: [{ name: 'MERV', value: 'merv-8' }, { name: 'Number Per Box (M)', value: String(pack) }] })) };
  assert.deepEqual([...wantedVariations(parent, [1, 2, 4]).keys()], [1, 2, 4]);
});

test('5-inch pages warn that other styles do not fit', () => {
  const html = sizePage('16x25x5', [offer('16x25x5', 'Filterbuy', 8, 24.99, 2)], opts);
  assert.match(html, /they don't swap/);
  assert.match(html, /M1-1056/);
  assert.doesNotMatch(sizePage('16x25x1', [offer('16x25x1', 'Filterbuy', 8, 6)], opts), /they don't swap/);
});

test('size page sums up stores, pack savings and rating steps', () => {
  const x = sizeInsights([offer('16x25x1', 'A', 8, 9, 4), offer('16x25x1', 'A', 8, 6, 12), offer('16x25x1', 'B', 13, 10, 6), offer('16x25x1', 'B', 4, 2, 6)]);
  assert.deepEqual(x.groups.map((g) => g.id), ['merv-8-10', 'merv-13-plus']);
  assert.deepEqual(x.ladder.map((o) => o.packCount), [4, 12]);
  assert.deepEqual(x.stores.map((s) => [s.name, ...s.cells.map((o) => o?.perFilter ?? null)]), [['A', 6, null], ['B', null, 10]]);
  assert.equal(sizeInsights([offer('16x25x1', 'A', 4, 2)]), null);
});

test('store match-ups compare only the same size, rating and pack', () => {
  const offers = [
    offer('16x25x1', 'Filterbuy', 8, 5), offer('16x25x1', 'Nordic Pure', 8, 6),
    offer('20x20x1', 'Filterbuy', 8, 7), offer('20x20x1', 'Nordic Pure', 8, 5),
    offer('20x25x1', 'Filterbuy', 8, 4), offer('20x25x1', 'Nordic Pure', 8, 5),
    offer('14x25x1', 'Filterbuy', 8, 4, 12), offer('14x25x1', 'Nordic Pure', 8, 1, 4), // different packs
  ];
  const m = matchStores('Filterbuy', 'Nordic Pure', offers);
  assert.deepEqual([m.pairs.length, m.winsA, m.winsB], [3, 2, 1]);
  assert.match(storeVsPage('Filterbuy', 'Nordic Pure', offers, opts), /noindex/, 'too few pairs to index');
  const ten = SIZES.slice(0, 10);
  const dear = [...ten.map((s) => offer(s, 'Filterbuy', 8, 10)), ...ten.map((s) => offer(s, 'Nordic Pure', 8, 15))];
  assert.match(storeVsPage('Filterbuy', 'Nordic Pure', dear, opts), /cheaper in 10<\/b>, by a median of 33%/);
  assert.match(storeVsPage('Nordic Pure', 'Discount Filters', [...ten.map((s) => offer(s, 'Nordic Pure', 8, 20)), ...ten.map((s) => offer(s, 'Discount Filters', 8, 15))], opts), /Discount Filters was cheaper in 10<\/b>, by a median of 25%/);
});

test('rating hubs list only that rating', () => {
  const html = mervHubPage(13, [offer('16x25x1', 'A', 13, 9), offer('16x25x1', 'A', 8, 5), offer('20x20x1', 'A', 8, 5)], opts);
  assert.match(html, /\$9\.00/);
  assert.doesNotMatch(html.slice(html.indexOf('<table'), html.indexOf('</table>')), /20x20x1/);
});

test('cost page and download report lowest and median per size and rating', () => {
  const offers = [offer('16x25x1', 'A', 8, 5, 12), offer('16x25x1', 'A', 8, 7, 6), offer('16x25x1', 'B', 8, 9, 4)];
  assert.deepEqual(priceSummary(offers).map((r) => [r.size, r.lowest, r.median, r.offers]), [['16x25x1', 5, 7, 3]]);
  assert.equal(pricesCsv(offers, '2026-12-19').split('\n')[1], '2026-12-19,16x25x1,MERV 8-10,5.00,7.00,3');
  const html = costPage(offers, opts);
  assert.match(html, /"@type":"Dataset"/);
  assert.match(html, /"license":"https:\/\/compareairfilters\.com\/price-data\/"/, 'Google asks for the terms the data is shared under');
  assert.match(html, /\$20\.00 a year/);
  const rare = costPage([...offers, offer('8x24x1', 'A', 8, 40)], opts);
  assert.match(rare, /\$20\.00 a year/, 'rare sizes do not move the headline');
});

test('drawings label the size and every new page has one h1, a title and a description', () => {
  assert.match(sizeSvg('16x25x1'), /15\.5 x 24\.5 x 0\.75/);
  const offers = SIZES.slice(0, 12).flatMap((s) => [offer(s, 'Filterbuy', 8, 5), offer(s, 'Nordic Pure', 8, 6)]);
  for (const html of [mervHubPage(8, offers, opts), storeVsPage('Filterbuy', 'Nordic Pure', offers, opts), costPage(offers, opts), sizeChartPage(offers, opts), scalesPage(opts), directionPage(opts)]) {
    assert.equal(html.match(/<h1>/g).length, 1);
    assert.ok(html.match(/<title>(.+?)<\/title>/)[1].length >= 30);
    assert.ok(html.match(/name="description" content="(.+?)"/)[1].length >= 70);
    assert.doesNotMatch(html, /undefined|NaN|Infinity/);
    JSON.parse(html.match(/ld\+json">(.+?)<\/script>/)[1]);
  }
  assert.equal(page({ path: '/', title: 't', description: 'd', body: '' }).match(/<main/g).length, 1);
});

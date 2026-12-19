import { test } from 'node:test';
import assert from 'node:assert/strict';
import { recordDay, series, sparkline } from '../src/lib/history.js';
import { changeMonths } from '../src/lib/sizes.js';
import { storeComparison, mervPremiums } from '../src/insights.js';
import { SITE } from '../src/site.js';
import { page } from '../src/lib/html.js';
import { contentPages } from '../src/content.js';
import { variantsOnProductPage, rowsFor } from '../src/collectors/discountfilters.js';

const offer = (size, retailer, merv, perFilter) => ({
  id: `${retailer}-${size}-${merv}-${perFilter}`, size, retailer,
  rating: { system: 'MERV', value: merv }, perFilter, packCount: 6, shipping: 0,
});

test('history records the lowest price per rating group and drops old days', () => {
  let h = recordDay({}, [offer('16x25x1', 'A', 8, 6), offer('16x25x1', 'B', 8, 5), offer('16x25x1', 'A', 13, 9)], '2026-12-17');
  h = recordDay(h, [offer('16x25x1', 'A', 8, 5.5)], '2026-12-18');
  assert.deepEqual(h['16x25x1']['2026-12-17'], { 'merv-8-10': 5, 'merv-13-plus': 9 });
  assert.deepEqual(series(h, '16x25x1', 'merv-8-10', 90, '2026-12-18').map((p) => p.price), [5, 5.5]);
  h = recordDay(h, [offer('16x25x1', 'A', 8, 5)], '2029-01-01');
  assert.equal(Object.keys(h['16x25x1']).length, 1);
});

test('sparkline needs two points', () => {
  assert.equal(sparkline([{ date: '2026-12-18', price: 5 }]), '');
  assert.match(sparkline([{ date: 'a', price: 5 }, { date: 'b', price: 6 }]), /^<svg/);
});

test('change interval follows filter depth', () => {
  assert.equal(changeMonths('16x25x1'), 3);
  assert.equal(changeMonths('20x25x4'), 6);
});

test('store comparison counts the cheapest store per size', () => {
  const offers = [
    offer('16x25x1', 'A', 8, 5), offer('16x25x1', 'B', 8, 6),
    offer('20x20x1', 'A', 8, 7), offer('20x20x1', 'B', 8, 4),
    offer('20x25x1', 'A', 8, 4), offer('20x25x1', 'B', 8, 4.5),
    offer('14x25x1', 'A', 8, 4), // only one store: not compared
    offer('14x25x1', 'C', 8, 3), // C sells too few sizes to get a column
  ];
  const { stores, rows, wins } = storeComparison(offers);
  assert.deepEqual(stores, ['A', 'B']);
  assert.equal(rows.length, 3);
  assert.deepEqual(wins, { A: 2, B: 1 });
});

test('MERV premium is the median ratio to MERV 8', () => {
  const { p11, p13 } = mervPremiums([
    offer('16x25x1', 'A', 8, 10), offer('16x25x1', 'A', 11, 12), offer('16x25x1', 'A', 13, 15),
    offer('20x20x1', 'A', 8, 10), offer('20x20x1', 'A', 11, 14), offer('20x20x1', 'A', 13, 15),
  ]);
  assert.equal(Math.round(p11 * 100), 130);
  assert.equal(Math.round(p13 * 100), 150);
});

test('Discount Filters variants become rows with their shipping rule', () => {
  const v = (sku, qty, price, merv, dims = [16, 25, 1]) => JSON.stringify({
    id: sku, sku, qty: String(qty), title: `Filter ${qty}-Pack`, url: `https:\\/\\/example.com\\/p${sku}\\/`,
    display_price: price, merv: String(merv), dim_x: dims[0], dim_y: dims[1], dim_z: dims[2], available: true, mfg_name: 'AIRx',
  });
  const html = `<script>var x = [${v('1', 4, '49.95', 8)},${v('2', 12, '89.95', 8)},${v('3', 6, '20.00', 8, [20, 20, 1])}];</script>`;
  const variants = variantsOnProductPage(html);
  assert.equal(variants.length, 3);
  const rows = rowsFor('16x25x1', variants, '2026-12-18T00:00:00Z');
  assert.equal(rows.length, 2); // the 20x20x1 variant is another size
  assert.equal(rows[0][6], '5.99'); // under $70 pays shipping
  assert.equal(rows[1][6], '0'); // $70 and over ships free
  assert.equal(rows[0][4], 'https://example.com/p1/');
});

test('store links use the affiliate template when one is set', async () => {
  const { AFFILIATE_LINKS, storeLink } = await import('../src/affiliates.js');
  const o = { retailer: 'Test Store', url: 'https://shop.example/a b/' };
  assert.equal(storeLink(o), o.url);
  AFFILIATE_LINKS['Test Store'] = 'https://track.example/c/1?u={url}';
  assert.equal(storeLink(o), 'https://track.example/c/1?u=https%3A%2F%2Fshop.example%2Fa%20b%2F');
  assert.equal(storeLink({ ...o, affiliate: true }), o.url);
  delete AFFILIATE_LINKS['Test Store'];
});

test('Nordic Pure keeps plain pleated MERV 8–13 in 4, 6 and 12 packs', async () => {
  const { wantedVariations, pickVariants } = await import('../src/collectors/nordicpure.js');
  const parent = { variations: [
    [1, 'merv-8', 6], [2, 'merv-8-carbon', 6], [3, 'merv-13', 12], [4, 'merv-16', 6], [5, 'merv-11', 24], [6, 'merv-11', 4],
  ].map(([id, merv, pack]) => ({ id, attributes: [{ name: 'MERV', value: merv }, { name: 'Number Per Box (M)', value: String(pack) }] })) };
  const wanted = wantedVariations(parent);
  assert.deepEqual([...wanted.keys()], [1, 3, 6]);
  const priced = (id, cents, stock = true) => ({ id, permalink: `https://shop.example/${id}`, is_in_stock: stock, is_purchasable: true, prices: { price: String(cents), currency_minor_unit: 2 } });
  const picked = pickVariants(wanted, [priced(3, 12999), priced(1, 4599), priced(6, 3999, false), priced(2, 100)]);
  assert.deepEqual(picked.map((p) => [p.id, p.merv, p.pack, p.price, p.inStock]),
    [[1, 8, 6, 45.99, true], [6, 11, 4, 39.99, false], [3, 13, 12, 129.99, true]]);
});

test('Nordic Pure sizes listed twice are read from both listings', async () => {
  const { parentsFor, dropRepeats } = await import('../src/collectors/nordicpure.js');
  const products = ['20x25x1-air-filter', '20x25x1-air-filter-2', '120x25x1-air-filter-2', '20x25x1-air-filter-25'].map((slug) => ({ slug }));
  assert.deepEqual(parentsFor('20x25x1', products).map((p) => p.slug), ['20x25x1-air-filter', '20x25x1-air-filter-2']);
  const v = (id, merv, pack, price, inStock = true) => ({ id, merv, pack, price, inStock });
  assert.deepEqual(dropRepeats([v(1, 8, 6, 50), v(2, 8, 6, 45), v(3, 8, 12, 70, false), v(4, 8, 12, 90)]).map((o) => o.id), [2, 4]);
});

test('depth comparison pairs face sizes and costs each per month', async () => {
  const { depthComparison } = await import('../src/insights.js');
  const o = (size, price, pack) => ({ id: `${size}-${price}`, retailer: 'A', size, rating: { system: 'MERV', value: 8 }, price, shipping: 0, packCount: pack, perFilter: price / pack, inStock: true });
  const rows = depthComparison([o('16x25x1', 30, 6), o('16x25x4', 60, 4), o('14x14x1', 20, 4)]);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].face, '16x25');
  assert.equal(rows[0].byDepth[1].perMonth.toFixed(2), (5 / 3).toFixed(2));
  assert.equal(rows[0].byDepth[4].perMonth, 15 / 6);
});

test('analytics loads only with a measurement ID, and the privacy page says so', () => {
  const opts = { stores: [] };
  const render = () => page({ path: '/', title: 't', description: 'd', body: '' });
  const saved = SITE.gaMeasurementId;
  try {
    SITE.gaMeasurementId = '';
    assert.doesNotMatch(render(), /googletagmanager/);
    assert.match(contentPages(opts)['/privacy/'], /sets no cookies of its own/);
    SITE.gaMeasurementId = 'G-TEST123';
    assert.match(render(), /gtag\/js\?id=G-TEST123/);
    assert.match(contentPages(opts)['/privacy/'], /Google Analytics/);
    assert.doesNotMatch(contentPages(opts)['/privacy/'], /sets no cookies of its own/);
    assert.doesNotMatch(page({ path: '/', title: 't', description: 'd', body: '', sample: true }), /googletagmanager/);
    SITE.gaMeasurementId = "G-1');alert(1)//";
    assert.throws(render);
  } finally { SITE.gaMeasurementId = saved; }
});

test('size pages open on the 10 cheapest pleated filters, with basic ones in their own tab', async () => {
  const { sizePage, FIRST_ROWS } = await import('../src/pages.js');
  const at = new Date().toISOString();
  const o = (merv, perFilter) => ({ ...offer('16x25x1', 'Store', merv, perFilter), title: `MERV ${merv} at ${perFilter}`, url: 'https://shop.example/', price: perFilter * 6, checkedAt: at });
  const rowsOf = (html) => [...html.matchAll(/<tr data-group="([^"]+)"( data-pleated)?( hidden)?>[\s\S]*?<\/tr>/g)];
  const html = sizePage('16x25x1', [o(4, 3), ...Array.from({ length: 12 }, (_, i) => o(i % 2 ? 8 : 13, 6 + i))], { sample: false });
  const rows = rowsOf(html);
  const visible = rows.filter((r) => !r[3]);
  assert.equal(rows.length, 13);
  assert.equal(visible.length, FIRST_ROWS);
  assert.ok(visible.every((r) => r[2]), 'only pleated rows are visible');
  assert.match(visible[0][0], /Cheapest/);
  assert.equal(html.match(/class="badge">Cheapest/g).length, 1);
  assert.match(html, /aria-pressed="true" data-filter="pleated"/);
  assert.match(html, /Show all 12</);
  assert.equal(html.match(/class="best-card"/g).length, 2, 'no card for basic filters when there are pleated ones');
  const basicOnly = rowsOf(sizePage('16x25x1', [o(4, 3)], { sample: false }));
  assert.equal(basicOnly.filter((r) => !r[3]).length, 1, 'a size with only basic filters still shows them');
});

test('every page shows the affiliate disclosure before its content', () => {
  const html = page({ path: '/', title: 't', description: 'd', body: 'BODY' });
  const at = html.indexOf('<b>Disclosure:</b> We earn a commission');
  assert.ok(at > 0 && at < html.indexOf('<main'));
});

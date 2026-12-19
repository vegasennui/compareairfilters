import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sizePrices, dataFiles, dataPage, ABOUT_DATA } from '../src/ai.js';
import { sizePage } from '../src/pages.js';

const at = '2026-12-19T12:00:00.000Z';
const offer = (size, retailer, merv, perFilter, extra = {}) => ({
  id: `${retailer}-${size}-${merv}`, size, retailer, title: `${size} MERV ${merv}, 6-Pack`, url: 'https://shop.example/item', inStock: true,
  rating: { system: 'MERV', value: merv }, perFilter, price: perFilter * 6, total: perFilter * 6, packCount: 6, shipping: 0, checkedAt: at, ...extra,
});
const offers = [offer('16x25x1', 'A', 8, 5), offer('16x25x1', 'B', 8, 4), offer('16x25x1', 'A', 13, 9, { shipping: null }), offer('16x25x1', 'B', 4, 1), offer('20x20x1', 'A', 11, 6)];

test('prices for programs match the page order and say when they expire', () => {
  const p = sizePrices('16x25x1', offers);
  assert.deepEqual(p.cheapest.map((x) => [x.rating, x.store, x.price_per_filter]), [['MERV 8-10', 'B', 4], ['MERV 13+', 'A', 9]]);
  assert.equal(p.cheapest_by_store.length, 3);
  assert.equal(p.cheapest[0].valid_until, '2026-12-22T12:00:00.000Z');
  assert.equal(p.cheapest[1].shipping_known, false);
  assert.equal(sizePrices('8x8x1', offers), null);
});

test('files point to our pages, disclose commissions and carry no store links', () => {
  const files = dataFiles(offers);
  assert.deepEqual(Object.keys(files).sort(), ['data/prices.json', 'data/sizes/16x25x1.json', 'data/sizes/20x20x1.json', 'llms.txt']);
  for (const [path, text] of Object.entries(files)) {
    assert.ok(text.includes('https://compareairfilters.com/sizes/'), path);
    assert.ok(text.includes('commission') && text.includes('/disclosure/'), path);
    assert.ok(!text.includes('shop.example'), path);
  }
  assert.equal(JSON.parse(files['data/prices.json']).sizes.length, 2);
});

test('size pages announce their JSON, and the data page shows everything we tell AIs', () => {
  assert.match(sizePage('16x25x1', offers, { sample: false }), /rel="alternate" type="application\/json" href="\/data\/sizes\/16x25x1\.json"/);
  assert.doesNotMatch(sizePage('8x8x1', offers, { sample: false }), /rel="alternate"/);
  const html = dataPage(offers, { sample: false });
  assert.match(html, /llms\.txt/); assert.match(html, /Affiliate disclosure/); assert.match(html, /\$4\.00/);
  assert.ok(ABOUT_DATA.disclosure.includes('commission'));
});

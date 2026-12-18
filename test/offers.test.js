import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normaliseSize } from '../src/lib/sizes.js';
import { parseRating, parsePackCount, normaliseOffer, priceJumpProblem, rankOffers } from '../src/lib/offers.js';
import { parseCsv } from '../src/lib/csv.js';
import { mapRow } from '../src/importers/formats.js';

const now = new Date('2026-12-16T12:00:00Z');
const base = { retailer: 'Store', title: '16x25x1 MERV 8 Air Filter, 6-Pack', url: 'https://example.com/a', price: '54.00', checkedAt: '2026-12-16T06:00:00Z' };

test('reads sizes in common formats', () => {
  assert.equal(normaliseSize('16x25x1'), '16x25x1');
  assert.equal(normaliseSize('25 x 16 x 1 Pleated'), '16x25x1');
  assert.equal(normaliseSize('Filter 20" x 20" x 1"'), '20x20x1');
  assert.equal(normaliseSize('Actual 15.5 x 24.5 x 0.75'), '16x25x1');
  assert.equal(normaliseSize('HEPA purifier filter'), null);
});

test('reads ratings', () => {
  assert.deepEqual(parseRating('MERV-11 pleated'), { system: 'MERV', value: 11 });
  assert.deepEqual(parseRating('Filtrete MPR 1500'), { system: 'MPR', value: 1500 });
  assert.deepEqual(parseRating('Honeywell FPR 7'), { system: 'FPR', value: 7 });
  assert.equal(parseRating('basic filter'), null);
});

test('reads pack counts without mistaking the size', () => {
  assert.equal(parsePackCount('16x25x1 MERV 8, 6-Pack'), 6);
  assert.equal(parsePackCount('Pack of 12 filters'), 12);
  assert.equal(parsePackCount('20x20x1 (4 Count)'), 4);
  assert.equal(parsePackCount('16x25x1 Filters MERV 8'), null);
});

test('computes delivered price per filter', () => {
  const { offer, problems } = normaliseOffer({ ...base, shipping: '6.00' }, now);
  assert.deepEqual(problems, []);
  assert.equal(offer.perFilter, 10);
  assert.equal(offer.size, '16x25x1');
});

test('holds stale, out-of-stock and unreadable offers', () => {
  assert.ok(normaliseOffer({ ...base, checkedAt: '2026-12-10T00:00:00Z' }, now).problems.some((p) => p.includes('older')));
  assert.ok(normaliseOffer({ ...base, inStock: 'Out of Stock' }, now).problems.includes('out of stock'));
  assert.ok(normaliseOffer({ ...base, title: '16x25x1 MERV 8 Filter' }, now).problems.includes('could not read pack count'));
  assert.ok(normaliseOffer({ ...base, price: '0.50' }, now).problems.some((p) => p.includes('looks wrong')));
});

test('holds big price jumps for review', () => {
  const { offer } = normaliseOffer(base, now);
  assert.match(priceJumpProblem(offer, { [offer.id]: { perFilter: 4 } }), /needs review/);
  assert.equal(priceJumpProblem(offer, { [offer.id]: { perFilter: 8.5 } }), null);
});

test('ranks by per-filter price, known shipping first on ties', () => {
  const a = normaliseOffer({ ...base, retailer: 'A', price: '60', shipping: '' }, now).offer;
  const b = normaliseOffer({ ...base, retailer: 'B', price: '60', shipping: '0', url: 'https://example.com/b' }, now).offer;
  const c = normaliseOffer({ ...base, retailer: 'C', price: '48', url: 'https://example.com/c' }, now).offer;
  assert.deepEqual(rankOffers([a, b, c]).map((o) => o.retailer), ['C', 'B', 'A']);
});

test('parses quoted CSV and maps Impact headers', () => {
  const rows = parseCsv('Name,Current Price,Product URL,Campaign Name\n"16x25x1 MERV 8, 6-Pack","54.00",https://x.test/p,Filterbuy\n');
  assert.equal(rows[0].Name, '16x25x1 MERV 8, 6-Pack');
  const raw = mapRow(rows[0], 'impact');
  assert.equal(raw.title, '16x25x1 MERV 8, 6-Pack');
  assert.equal(raw.price, '54.00');
  assert.equal(raw.retailer, 'Filterbuy');
});

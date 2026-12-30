import { test } from 'node:test';
import assert from 'node:assert/strict';
import { feedKey, feedsFor, toOffer, usable, toCsv, STORES } from '../src/collectors/awin.js';
import { parseCsv } from '../src/lib/csv.js';
import { mapRow } from '../src/importers/formats.js';
import { normaliseOffer } from '../src/lib/offers.js';

const KEY = '0123456789abcdef0123456789abcdef';
const store = STORES[73760];
const now = new Date('2026-12-30T12:00:00Z');
const row = (o = {}) => ({
  aw_deep_link: 'https://www.awin1.com/pclick.php?p=1&a=3192389&m=73760', product_name: '16x25x1 MERV 8 Furnace Air Filter, 12-Pack',
  aw_product_id: '111', merchant_product_id: 'ff-1', merchant_deep_link: 'https://www.filtersfast.com/p/1', search_price: '107.88',
  currency: 'USD', delivery_cost: '', stock_status: 'instock', brand_name: 'FiltersFast', ...o,
});

test('takes the feed key alone or from either link on the Create-a-Feed page', () => {
  assert.equal(feedKey(` ${KEY}\n`), KEY);
  assert.equal(feedKey(`https://productdata.awin.com/datafeed/download/apikey/${KEY}/language/en/fid/1/format/csv/`), KEY);
  assert.equal(feedKey(`https://ui.awin.com/productdata-darwin-download/publisher/3192389/${KEY}/1/feedList`), KEY);
  assert.equal(feedKey(''), null);
  assert.equal(feedKey('https://ui.awin.com/create-a-feed'), null);
});

test('picks only the feeds of the store we joined', () => {
  const list = `Advertiser ID,Advertiser Name,Primary Region,Membership Status,Datafeed Format,Feed ID,Feed Name,Language,Vertical,Last Imported,Last Checked,No of products,URL
73760,FiltersFast.com,US,active,Awin,9,Default,English,,2026-12-30 03:00:00,2026-12-30 09:00:00,20453,https://productdata.awin.com/x
125512,Filter King,US,Not Joined,Awin,8,Default,English,,2026-12-30 03:00:00,2026-12-30 09:00:00,12637,https://productdata.awin.com/y
`;
  const feeds = feedsFor(list, 73760);
  assert.equal(feeds.length, 1);
  assert.equal(feeds[0].id, '9');
  assert.equal(feeds[0].checked.toISOString(), '2026-12-30T09:00:00.000Z');
  assert.deepEqual(feedsFor(list, 125512), []);
});

test('uses a pack only when its delivered price is known', () => {
  const { offer } = toOffer(row(), store, now);
  assert.equal(offer.shipping, 0);
  assert.equal(offer.pack_count, 12);
  assert.equal(offer.size, '16x25x1');
  assert.match(toOffer(row({ search_price: '99.00' }), store, now).skip, /shipping not published/);
  assert.match(toOffer(row({ search_price: '49.99', delivery_cost: '0.00' }), store, now).skip, /shipping not published/);
  assert.equal(toOffer(row({ search_price: '49.99', delivery_cost: '7.95' }), store, now).offer.shipping, 7.95);
});

test('leaves out rows that are not one clear furnace filter pack', () => {
  const why = (product_name, more) => toOffer(row({ product_name, ...more }), store, now).skip;
  assert.match(why('GE MWF Refrigerator Water Filter, 3-Pack'), /not a furnace/);
  assert.match(why('16x25x1 Washable Air Filter MERV 8 1-Pack'), /not a furnace/);
  assert.match(why('15.5x24.5x1 MERV 8 Air Filter, 12-Pack'), /decimal/);
  assert.match(why('16x25x1 MERV 8 Air Filter'), /pack count/);
  assert.match(why('16x25x1 Pleated Air Filter, 12-Pack'), /rating/);
  assert.match(why('Aprilaire 213 Filters Fast® Replacement for AprilAire 213, 20x25x4 MERV 13 Healthy Home Air Filter'), /pack count/);
  assert.match(why('AprilAire 413 Replacement Filter, 16x25x4 MERV 13 Filters Fast Brand'), /pack count/);
  assert.match(why('19x31x1 MERV 8 Air Filter, 12-Pack'), /without a page/);
  assert.match(why('16x25x5 MERV 11 Air Filter for Trion Air Bear, 4-Pack', { description: 'Not for FC100A1029' }), /5-inch/);
  assert.match(why('Filters Fast® Replacement for Goodman 9183950 MERV 11, 16x25x5 Filter - 2-Pack', { keywords: 'X6670' }), /5-inch/);
  assert.equal(why('FILXXCAR0020 Filters Fast® FFC20255HON Replacement 20x25x5 MERV 11 AC & Furnace Air Filter - 4-Pack'), undefined);
  for (const s of ['soldout', 'cancelled', 'backorder', '']) assert.match(why('16x25x1 MERV 8 Air Filter, 12-Pack', { stock_status: s }), /^stock/);
  assert.equal(why('16x25x5 MERV 11 Honeywell FC100A1029 Furnace Filter, 4-Pack'), undefined);
  assert.match(why('16x25x1 MERV 8 Air Filter, 12-Pack', { currency: 'CAD' }), /US dollars/);
});

test('ignores a feed file the store stopped updating, and repeats', () => {
  const feed = (imported) => ({ id: '9', imported: new Date(imported), checked: new Date('2026-12-30T09:00:00Z'), rows: [row(), row()] });
  const fresh = usable([feed('2026-12-29T03:00:00Z')], store, now);
  assert.equal(fresh.offers.length, 1);
  assert.equal(fresh.offers[0].checked_at, '2026-12-30T09:00:00.000Z');
  assert.equal(fresh.skipped['listed twice'], 1);
  assert.equal(usable([feed('2026-12-01T03:00:00Z')], store, now).offers.length, 0);
});

test('its file imports into an offer the site can publish, with the tracking link', () => {
  const { offers } = usable([{ id: '9', imported: now, checked: now, rows: [row({ product_name: '16x25x1 "Gold" MERV 8, Air Filter, 12-Pack' })] }], store, now);
  const { offer, problems } = normaliseOffer({ ...mapRow(parseCsv(toCsv(offers))[0], 'manual') }, now);
  assert.deepEqual(problems, []);
  assert.equal(offer.perFilter, 8.99);
  assert.equal(offer.affiliate, true);
  assert.match(offer.url, /^https:\/\/www\.awin1\.com\//);
});

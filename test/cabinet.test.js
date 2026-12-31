import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CABINET, cabinetRow, pickCabinet, cabinetSection } from '../src/cabinet.js';
import { cabinetData } from '../src/collectors/awin.js';
import { SIZES } from '../src/lib/sizes.js';
import { sizePage } from '../src/pages.js';

const now = new Date('2026-12-31T12:00:00Z');
const link = 'https://www.awin1.com/pclick.php?p=1&a=3192389&m=73760';
const OWN = '255649-105 Filters Fast® Replacement for Trion Air Bear 255649-105 16x25x5 MERV 8 Furnace & AC Air Filter - 2-Pack';
const GENUINE = 'Genuine Trion Air Bear 255649-105 16x25x5 MERV 8 Furnace & AC Air Filter';
// FiltersFast leaves the currency blank.
const row = (product_name, search_price, o = {}) => ({ product_name, search_price: String(search_price), currency: '', stock_status: 'instock', aw_deep_link: link, description: 'A pleated air filter.', ...o });
const own = (r) => pickCabinet([r])['16x25x5|255649-105|own'];
const genuine = (...rows) => pickCabinet(rows)['16x25x5|255649-105|genuine'];

test('reads a pack for a named part number and size', () => {
  assert.deepEqual(own(row(OWN, 59.95)), { price: 59.95, pack: 2, merv: 8, url: link });
});

test('keeps the genuine filter and the store\'s own version apart', () => {
  const picks = pickCabinet([row(OWN, 59.95), row(`${GENUINE} - 3-Pack`, 104.95)]);
  assert.deepEqual(Object.keys(picks).sort(), ['16x25x5|255649-105|genuine', '16x25x5|255649-105|own']);
});

test('takes the cheapest per filter when the same filter is listed in several packs', () => {
  assert.equal(genuine(row(GENUINE, 43.95), row(`${GENUINE} - 3-Pack`, 104.95)).pack, 3);
});

test('counts a listing with no pack count as one filter, unless its description suggests more', () => {
  assert.equal(genuine(row(GENUINE, 43.95)).pack, 1);
  assert.equal(genuine(row(GENUINE, 43.95, { description: 'Sold as a 2-pack.' })), undefined);
  assert.equal(genuine(row(GENUINE, 43.95, { description: 'A case of 4.' })), undefined);
  assert.equal(genuine(row(GENUINE, 43.95, { description: '' })), undefined);
});

test('does not read a part number followed by the store name as a pack count', () => {
  const title = 'Aprilaire 213 Filters Fast® Replacement for AprilAire 213, 20x25x4 MERV 13 Healthy Home Air Filter - Guaranteed Fit';
  assert.equal(pickCabinet([row(title, 52.95)])['20x25x4|213|own'].pack, 1);
});

test('does not mistake a longer part number for a shorter one', () => {
  assert.equal(cabinetRow(row('AprilAire 2130 20x25x4 MERV 13 Air Filter, 2-Pack', 90)), null);
});

test('says why a listing for one of our part numbers was turned down', () => {
  const why = (title, o) => cabinetRow(row(title, 59.95, o)).skip;
  assert.equal(why(OWN), undefined);
  assert.match(why(OWN, { stock_status: 'soldout' }), /stock/);
  assert.match(why(OWN, { currency: 'CAD' }), /dollars/);
  assert.match(why(OWN, { search_price: '0' }), /price/);
  assert.match(why(OWN, { search_price: '5.99' }), /price/); // no 5-inch filter costs $3
  assert.match(why(OWN, { search_price: '599.50' }), /price/);
  assert.match(why(OWN, { aw_deep_link: 'https://example.com/' }), /link/);
  assert.match(why(OWN.replace('MERV 8 ', '')), /MERV/);
  assert.equal(cabinetRow(row('16x25x1 MERV 8 Air Filter, 12-Pack', 50)), null); // not one of ours
  assert.equal(cabinetRow(row(OWN.replace('16x25x5', '20x25x5'), 59.95)), null); // part and size disagree
});

const offer = (price, pack) => ({ price, pack, merv: 8, url: link });
const saved = { checkedAt: '2026-12-31T06:00:00Z', offers: { '16x25x5|255649-105|own': offer(59.95, 2), '16x25x5|255649-105|genuine': offer(104.95, 3) } };
const only = (price, pack) => cabinetSection('16x25x5', { ...saved, offers: { '16x25x5|255649-105|own': offer(price, pack) } }, now);

test('shows the per-filter price for the smallest order that ships free', () => {
  const html = only(59.95, 2); // two packs are over $99, so four filters arrive for $119.90
  assert.match(html, /255649-105/);
  assert.match(html, /\$29\.98/);
  assert.match(html, /4 filters for \$119\.90/);
});

test('one pack is enough when it costs over $99, but not at exactly $99', () => {
  assert.match(only(99.01, 3), /3 filters for \$99\.01/);
  assert.match(only(99, 3), /6 filters for \$198\.00/);
  assert.match(only(120, 1), /1 filter for \$120\.00/);
});

test('heads the table with the names people search for', () => {
  const april = { ...saved, offers: { '20x25x4|210|genuine': offer(72.99, 1), '20x25x4|213|own': offer(52.95, 1) } };
  assert.match(cabinetSection('20x25x4', april, now), /<h2>AprilAire 210 and 213 filter prices \(20x25x4\)<\/h2>/);
  assert.match(cabinetSection('16x25x5', saved, now), /<h2>Trion Air Bear filter prices \(16x25x5\)<\/h2>/);
});

test('names the genuine filter and the store\'s own version', () => {
  const html = cabinetSection('16x25x5', saved, now);
  assert.match(html, /Genuine Trion Air Bear/);
  assert.match(html, /Filters Fast brand/);
});

test('labels each figure, because phones hide the column headings', () => {
  const html = cabinetSection('16x25x5', saved, now);
  for (const label of ['Per filter', 'Smallest order with free shipping']) assert.ok(html.includes(`data-label="${label}"`), label);
});

test('says shipping on smaller orders is extra, and marks the links as paid', () => {
  const html = cabinetSection('16x25x5', saved, now);
  assert.match(html, /Smaller orders cost extra/);
  assert.match(html, /rel="sponsored nofollow noopener"/);
  assert.match(html, /data-store="FiltersFast"/);
  assert.ok(html.includes('data-checked="2026-12-31T06:00:00Z"'));
});

test('shows nothing when prices are missing, old, or for a size without these cabinets', () => {
  assert.equal(cabinetSection('16x25x5', null, now), '');
  assert.equal(cabinetSection('16x25x5', { ...saved, checkedAt: '2026-12-28T06:00:00Z' }, now), '');
  assert.equal(cabinetSection('16x25x1', saved, now), '');
  assert.equal(cabinetSection('20x25x5', saved, now), '');
});

test('the size page carries the table without counting it as a compared price', () => {
  const html = sizePage('16x25x5', [], { sample: false, cabinet: saved, now });
  assert.match(html, /255649-105[\s\S]*View at FiltersFast/);
  assert.match(html, /content="noindex"/);
});

test('the fit table points to the separate prices only when they are shown', () => {
  const fit = (cabinet) => sizePage('16x25x5', [], { sample: false, cabinet, now }).match(/they don't swap[\s\S]*?<\/section>/)[0];
  assert.match(fit(saved), /Trion Air Bear 255649-105[\s\S]*?<a href="#cabinet">Separately<\/a>/);
  assert.doesNotMatch(fit(null), /#cabinet/);
});

test('every listed part belongs to a size that has a page', () => {
  assert.ok(Object.keys(CABINET).length);
  for (const size of Object.keys(CABINET)) assert.ok(SIZES.includes(size), size);
});

test('saves the picks with the time Awin last looked at the store\'s file', () => {
  const feed = (imported, rows = [row(OWN, 59.95)]) => ({ id: '9', imported: new Date(imported), checked: new Date('2026-12-31T09:00:00Z'), rows });
  const data = cabinetData([feed('2026-12-30T03:00:00Z')], now);
  assert.equal(data.checkedAt, '2026-12-31T09:00:00.000Z');
  assert.equal(data.offers['16x25x5|255649-105|own'].price, 59.95);
  assert.equal(cabinetData([feed('2026-12-01T03:00:00Z')], now), null); // a file the store stopped updating
  assert.equal(cabinetData([feed('2026-12-30T03:00:00Z', [])], now), null);
});

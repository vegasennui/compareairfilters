import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CABINET, pickCabinet, cabinetSection } from '../src/cabinet.js';
import { sizePage } from '../src/pages.js';

const now = new Date('2026-12-31T12:00:00Z');
const link = 'https://www.awin1.com/pclick.php?p=1&a=3192389&m=73760';
const TRION = '255649-105 Filters Fast® Replacement for Trion Air Bear 255649-105 16x25x5 MERV 8 Furnace & AC Air Filter - 2-Pack';
const row = (product_name, search_price, o = {}) => ({ product_name, search_price: String(search_price), currency: 'USD', stock_status: 'instock', aw_deep_link: link, aw_product_id: '1', ...o });
const picked = (...rows) => pickCabinet(rows)['16x25x5|255649-105'];

test('reads a pack for a named part number and size', () => {
  assert.deepEqual(picked(row(TRION, 59.95)), { title: TRION, price: 59.95, pack: 2, merv: 8, url: link });
});

test('takes the cheapest per filter when a part is listed more than once', () => {
  const genuine = 'Genuine Trion Air Bear 255649-105 16x25x5 MERV 8 Furnace & AC Air Filter - 3-Pack';
  assert.equal(picked(row(TRION, 59.95), row(genuine, 84)).price, 84);
});

test('leaves out anything that is not a clear, buyable pack', () => {
  assert.equal(picked(row(TRION, 59.95, { stock_status: 'soldout' })), undefined);
  assert.equal(picked(row(TRION, 59.95, { currency: 'CAD' })), undefined);
  assert.equal(picked(row(TRION, 0)), undefined);
  assert.equal(picked(row(TRION.replace(' - 2-Pack', ''), 59.95)), undefined);
  assert.equal(picked(row(TRION.replace('16x25x5', '20x25x5'), 59.95)), undefined);
  assert.equal(picked(row(TRION.replace('MERV 8 ', ''), 59.95)), undefined);
  assert.equal(picked(row(TRION, 59.95, { aw_deep_link: 'https://example.com/' })), undefined);
});

test('does not mistake a longer part number for a shorter one', () => {
  const longer = 'AprilAire 2130 20x25x4 MERV 13 Air Filter, 2-Pack';
  assert.equal(pickCabinet([row(longer, 90)])['20x25x4|213'], undefined);
});

const saved = { checkedAt: '2026-12-31T06:00:00Z', offers: { '16x25x5|255649-105': { title: TRION, price: 59.95, pack: 2, merv: 8, url: link } } };

test('shows the per-filter price for an order big enough to ship free', () => {
  const html = cabinetSection('16x25x5', saved, now);
  assert.match(html, /255649-105/);
  assert.match(html, /\$29\.98/); // 2 × $59.95 is over $99, so four filters arrive for $119.90
  assert.match(html, /2 packs, \$119\.90/);
});

test('one pack is enough when it costs over $99, but not at exactly $99', () => {
  const at = (price) => cabinetSection('16x25x5', { ...saved, offers: { '16x25x5|255649-105': { ...saved.offers['16x25x5|255649-105'], price } } }, now);
  assert.match(at(99.01), /1 pack, \$99\.01/);
  assert.match(at(99), /2 packs, \$198\.00/);
});

test('says shipping on smaller orders is extra, and marks the links as paid', () => {
  const html = cabinetSection('16x25x5', saved, now);
  assert.match(html, /smaller orders/i);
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

test('every listed part belongs to a size that has a page', async () => {
  const { SIZES } = await import('../src/lib/sizes.js');
  for (const size of Object.keys(CABINET)) assert.ok(SIZES.includes(size), size);
});

test('saves the picks with the time Awin last looked at the store\'s file', async () => {
  const { cabinetData } = await import('../src/collectors/awin.js');
  const feed = (imported, checked) => ({ id: '9', imported: new Date(imported), checked: new Date(checked), rows: [row(TRION, 59.95)] });
  const data = cabinetData([feed('2026-12-30T03:00:00Z', '2026-12-31T09:00:00Z')], now);
  assert.equal(data.checkedAt, '2026-12-31T09:00:00.000Z');
  assert.equal(data.offers['16x25x5|255649-105'].price, 59.95);
  assert.equal(cabinetData([feed('2026-12-01T03:00:00Z', '2026-12-31T09:00:00Z')], now), null); // forgotten file
  assert.equal(cabinetData([{ ...feed('2026-12-30T03:00:00Z', '2026-12-31T09:00:00Z'), rows: [] }], now), null);
});

test('says why a listing for one of our part numbers was turned down', async () => {
  const { cabinetRow } = await import('../src/cabinet.js');
  assert.equal(cabinetRow(row('16x25x1 MERV 8 Air Filter, 12-Pack', 50)), null); // not one of ours
  assert.equal(cabinetRow(row(TRION, 59.95)).skip, undefined);
  assert.match(cabinetRow(row(TRION, 59.95, { stock_status: 'soldout' })).skip, /stock/);
  assert.match(cabinetRow(row(TRION, 59.95, { currency: 'CAD' })).skip, /dollars/);
  assert.match(cabinetRow(row(TRION.replace(' - 2-Pack', ''), 59.95)).skip, /pack count/);
  assert.match(cabinetRow(row(TRION, 59.95, { aw_deep_link: '' })).skip, /link/);
});

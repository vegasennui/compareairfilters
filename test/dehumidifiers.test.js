import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ALORAIR, OTHERS, REF_CHECKED, REF_MAX_DAYS } from '../src/dehumidifier-specs.js';
import { pickPrices } from '../src/collectors/alorair.js';
import { withPrices, rank, perPint, removalCost, coverage, moneyNote, dehumidifierPages, dehumidifierJson, hubPage, HUB } from '../src/dehumidifiers.js';

const now = new Date(`${REF_CHECKED}T18:00:00Z`);
const saved = (hoursOld = 1, inStock = true) => ({
  checkedAt: new Date(now - hoursOld * 36e5).toISOString(),
  prices: Object.fromEntries(ALORAIR.map((m) => [m.id, { price: m.pints * 10, inStock }])),
});
const opts = { sample: false };

test('specs are complete, unique and believable', () => {
  const all = [...ALORAIR, ...OTHERS];
  assert.equal(new Set(all.map((m) => m.id)).size, all.length);
  assert.equal(new Set(all.map((m) => m.url)).size, all.length);
  for (const m of all) {
    assert.ok(m.pints > 0 && m.sqft > 0 && typeof m.pump === 'boolean', m.id);
    assert.match(m.url, /^https:\/\//);
    if (m.max) assert.ok(m.max > m.pints * 1.8, `${m.id}: the 90°F figure should be about double`);
    if (m.cool) assert.ok(m.cool.pints < m.pints && [65, 73].includes(m.cool.at) && m.cool.by, m.id);
  }
});

test('AlorAir prices are matched by product address, and odd prices are left out', () => {
  const p = (handle, price, available = true) => ({ handle, variants: [{ price, available }] });
  const [a, b, c] = ALORAIR;
  assert.deepEqual(pickPrices([p(a.handle, '399.72'), p(b.handle, '1.00'), p(c.handle, '337.24', false), p('something-else', '500')]),
    { [a.id]: { price: 399.72, inStock: true }, [c.id]: { price: 337.24, inStock: false } });
  assert.deepEqual(pickPrices([]), {});
});

test('old, missing and out-of-stock prices are hidden', () => {
  const shown = (models, brand) => models.filter((m) => (brand ? m.brand === brand : m.brand !== 'AlorAir') && m.price).length;
  assert.equal(shown(withPrices(saved(), now), 'AlorAir'), ALORAIR.length);
  assert.equal(shown(withPrices(saved(80), now), 'AlorAir'), 0);
  assert.equal(shown(withPrices(saved(1, false), now), 'AlorAir'), 0);
  assert.equal(shown(withPrices(null, now), 'AlorAir'), 0);
  assert.equal(shown(withPrices(null, now)), OTHERS.length);
  assert.equal(shown(withPrices(null, new Date(+now + (REF_MAX_DAYS + 1) * 864e5))), 0);
});

test('models rank by price per pint, with unpriced ones last', () => {
  const models = withPrices(saved(), now);
  models[0].price = null;
  const ranked = rank(models);
  const priced = ranked.filter((m) => m.price).map(perPint);
  assert.deepEqual(priced, [...priced].sort((a, b) => a - b));
  assert.equal(ranked.at(-1).id, models[0].id);
});

test('running cost follows from pints, efficiency and the electric rate', () => {
  assert.ok(Math.abs(removalCost(20, 2, 0.2) - 0.946) < 0.001); // 9.46 L at 2 L/kWh is 4.73 kWh
});

test('coverage shrinks as the space gets leakier', () => {
  for (const m of [...ALORAIR, ...OTHERS]) assert.ok(coverage(m, 0) >= coverage(m, 1) && coverage(m, 1) > coverage(m, 2), m.id);
  const c70 = OTHERS.find((m) => m.id === 'C70');
  assert.deepEqual([0, 1, 2].map((l) => coverage(c70, l)), [2600, 2200, 1800]);
});

test('every page works with prices, without AlorAir prices and without any', () => {
  const later = new Date(+now + (REF_MAX_DAYS + 1) * 864e5);
  for (const models of [withPrices(saved(), now), withPrices(null, now), withPrices(null, later)]) {
    const pages = dehumidifierPages(models, opts);
    assert.equal(Object.keys(pages).length, 7);
    const titles = new Set();
    for (const [path, html] of Object.entries(pages)) {
      assert.ok(path.startsWith(HUB));
      assert.equal(html.match(/<h1>/g).length, 1, path);
      assert.doesNotMatch(html.replace(/<script[\s\S]*?<\/script>/g, ''), /undefined|NaN|Infinity|\$null/, path);
      assert.ok(html.indexOf('class="disclosure"') < html.indexOf('<h1>'), path);
      const title = html.match(/<title>(.*?)<\/title>/)[1], description = html.match(/name="description" content="(.*?)"/)[1];
      assert.ok(title.length <= 75, `${path}: title is ${title.length}`);
      assert.ok(description.length <= 170, `${path}: description is ${description.length}`);
      titles.add(title);
      for (const a of html.match(/<a [^>]*data-store=[^>]*>/g) ?? []) assert.match(a, /rel="sponsored nofollow noopener"/);
    }
    assert.equal(titles.size, 7);
  }
});

test('live AlorAir prices carry the marker the browser uses to hide them when old', () => {
  const html = hubPage(withPrices(saved(), now), opts).replace(/<script[\s\S]*?<\/script>/g, '');
  const bare = html.replace(/<span data-checked[\s\S]*?<\/time><\/span><\/span>/g, '').replace(/<span data-checked="[^"]*">(?:(?!<span).)*?<\/span>/g, '').replace(/<div class="best-card" data-checked[\s\S]*?<\/div>/g, '');
  assert.doesNotMatch(bare, /\$(350|530|550|600|850|900)\.00/);
});

test('the money note appears only once a store pays us, and names who does not', () => {
  assert.equal(moneyNote({}), '');
  assert.match(moneyNote({ AlorAir: 'x' }), /commission on sales at AlorAir, and nothing at Sylvane/);
});

test('dehumidifier JSON says when each price expires', () => {
  const j = JSON.parse(dehumidifierJson(withPrices(saved(), now), now));
  assert.equal(j.models.length, ALORAIR.length + OTHERS.length);
  for (const m of j.models) assert.ok(Date.parse(m.valid_until) > Date.parse(m.checked_at), m.model);
  const none = JSON.parse(dehumidifierJson(withPrices(null, new Date(+now + 200 * 864e5)), now));
  assert.ok(none.models.every((m) => m.price === null && m.valid_until === null));
});

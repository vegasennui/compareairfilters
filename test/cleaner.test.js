import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DESIGNS, builds, cheapestSet, room, cleanerPage, CLEANER_PATH } from '../src/cleaner.js';
import { homePage } from '../src/pages.js';
import { contentPages } from '../src/content.js';
import { existsSync } from 'node:fs';

const offer = (size, packCount, total, value = 13, system = 'MERV') => ({ id: `${size}-${packCount}-${value}`, retailer: 'Filterbuy', title: `${size} MERV ${value}`, url: 'https://filterbuy.com/x', size, rating: { system, value }, packCount, price: total, shipping: 0, total, perFilter: total / packCount, checkedAt: new Date().toISOString() });

test('prices the pack a careful buyer would choose', () => {
  const o = [offer('20x20x1', 1, 34), offer('20x20x1', 4, 41), offer('20x20x1', 6, 50), offer('20x20x1', 12, 82), offer('20x20x1', 4, 9, 8), offer('20x20x1', 4, 9, 10, 'FPR')];
  assert.equal(cheapestSet(o, '20x20x1', 4).total, 41);   // not the 12-pack, and never a lower rating
  assert.equal(cheapestSet(o, '20x20x1', 1).total, 41);   // four for $41 beats one for $34
  assert.equal(cheapestSet(o, '20x20x1', 5).total, 50);
  assert.equal(cheapestSet(o, '16x20x2', 2), null);
});

test('designs carry the measured figures and EPA room sizes', () => {
  assert.deepEqual(DESIGNS.map((d) => d.cadr), [111, 156, 248, 263, 401, 600]);
  assert.equal(room(65), 100); assert.equal(room(390), 600);   // EPA's sizing table
  const box = builds([offer('20x20x1', 4, 41), offer('20x20x1', 6, 50)]).find((d) => d.id === 'box');
  assert.equal(box.filters, 41); assert.equal(box.used, 41);
});

test('the DIY cleaner page works with prices and without', () => {
  const full = cleanerPage([offer('20x20x1', 4, 41)], {}), empty = cleanerPage([], {});
  assert.match(full, /about <b>\$66\.00<\/b>/);
  for (const html of [full, empty]) { assert.doesNotMatch(html, /NaN|undefined|null/); assert.equal((html.match(/<h1/g) ?? []).length, 1); assert.ok(html.includes(CLEANER_PATH)); }
});

test('every photo on the pages exists and has a size', () => {
  for (const html of [homePage([], {}), cleanerPage([], {}), ...Object.values(contentPages({}))]) {
    for (const [, src] of html.matchAll(/(?:src="|srcset="|, )(\/photos\/[^" ]+)/g)) assert.ok(existsSync(`public${src}`), src);
    for (const [img] of html.matchAll(/<img[^>]*\/photos\/[^>]*>/g)) assert.match(img, /width="\d+" height="\d+"/);
  }
});

test('the calculator can price one store, and says what we know about Filterbuy', () => {
  const nordic = { ...offer('20x20x1', 6, 80), retailer: 'Nordic Pure' };
  const html = cleanerPage([offer('20x20x1', 4, 41), nordic], {});
  const builds = JSON.parse(html.match(/data-builds='([^']+)'/)[1].replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&'));
  const box = builds.find((b) => b.id === 'box');
  assert.deepEqual([box.by[''].filters, box.by[''].from, box.by['Nordic Pure'].filters, box.by['Nordic Pure'].spare], [41, 'Filterbuy', 80, 2]);
  assert.match(html, /Before you pick Filterbuy/);
  assert.doesNotMatch(cleanerPage([nordic], {}), /Before you pick Filterbuy/);
});

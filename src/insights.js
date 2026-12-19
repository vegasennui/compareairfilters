// Pages built from the price data itself, so they update with every build.
import { SIZES, POPULAR, changeMonths } from './lib/sizes.js';
import { ratingGroup, rankOffers } from './lib/offers.js';
import { page, esc, money, sizeLabel, articleSchema } from './lib/html.js';

export const MONTH = () => new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });

// Cheapest per-filter offer for each (size, key) pair.
function cheapest(offers, keyFn) {
  const out = new Map();
  for (const o of rankOffers(offers)) {
    const k = `${o.size}|${keyFn(o)}`;
    if (!out.has(k)) out.set(k, o);
  }
  return out;
}

export const median = (xs) => {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

const pct = (r) => `${Math.round((r - 1) * 100)}%`;

// ---------- Which store is cheapest ----------
export function storeComparison(offers, group = 'merv-8-10') {
  const mid = offers.filter((o) => ratingGroup(o.rating) === group);
  // Stores with prices for only a couple of sizes add empty columns, not insight.
  const count = {};
  for (const o of mid) (count[o.retailer] ??= new Set()).add(o.size);
  const stores = Object.keys(count).filter((s) => count[s].size >= 3).sort();
  const best = cheapest(mid, (o) => o.retailer);
  const rows = [];
  for (const size of SIZES) {
    const prices = stores.map((s) => best.get(`${size}|${s}`) ?? null);
    const have = prices.filter(Boolean);
    if (have.length < 2) continue;
    const win = rankOffers(have)[0];
    rows.push({ size, prices, winner: win.retailer });
  }
  const wins = Object.fromEntries(stores.map((s) => [s, rows.filter((r) => r.winner === s).length]));
  return { stores, rows, wins };
}

export function storesPage(offers, { sample }) {
  const { stores, rows, wins } = storeComparison(offers);
  const leader = Object.entries(wins).sort((a, b) => b[1] - a[1])[0];
  const byGroup = [['merv-11-12', 'MERV 11–12'], ['merv-13-plus', 'MERV 13+']].map(([id, label]) => {
    const c = storeComparison(offers, id);
    const top = Object.entries(c.wins).sort((a, b) => b[1] - a[1])[0];
    return c.rows.length && top ? `<li><b>${label}</b>: ${esc(top[0])} was cheapest in ${top[1]} of ${c.rows.length} sizes</li>` : '';
  }).join('');
  const summary = rows.length && leader
    ? `In ${MONTH()}, <b>${esc(leader[0])}</b> had the cheapest MERV 8–10 filter per filter in <b>${leader[1]} of ${rows.length}</b> sizes sold by more than one store we track.`
    : 'We need prices from at least two stores for the same size to compare them.';
  const body = `
<article class="wrap section">
  <nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a> › Cheapest store</nav>
  <h1>Which store sells the cheapest air filters?</h1>
  <p class="lede">${summary} It depends on the size, so check yours below.</p>
  <ul class="win-list">${stores.map((s) => `<li><b>${esc(s)}</b>: cheapest in ${wins[s]} ${wins[s] === 1 ? 'size' : 'sizes'}</li>`).join('')}</ul>
  ${byGroup ? `<h2>Higher ratings</h2><ul>${byGroup}</ul>` : ''}
  ${rows.length ? `<div class="table-wrap"><table class="simple store-table">
    <caption>Cheapest MERV 8–10 price per filter at each store, any pack size, shipping included where published</caption>
    <thead><tr><th>Size</th>${stores.map((s) => `<th>${esc(s)}</th>`).join('')}</tr></thead>
    <tbody>${rows.map((r) => `<tr><td><a href="/sizes/${r.size}/">${sizeLabel(r.size)}</a></td>${r.prices.map((o) => !o ? '<td class="muted">–</td>' : `<td${o.retailer === r.winner ? ' class="win"' : ''}>${money(o.perFilter)}<span class="muted"> · ${o.packCount}-pack</span></td>`).join('')}</tr>`).join('')}</tbody>
  </table></div>` : ''}
  <h2>Why the cheapest store changes</h2>
  <p>Stores price each size separately, and the lowest price per filter usually comes from the biggest pack. A store that is cheapest for 16 × 25 × 1 can be dearer for 20 × 20 × 1. Shipping matters too: some stores ship free on every order, others only above a minimum, so small packs can cost more than they first appear.</p>
  <p>This table only compares MERV 8–10, the rating most homes use. Each size page compares every rating and pack. Prices update daily; anything older than 72 hours is left out.</p>
  <p><a class="btn" href="/sizes/">Compare every pack for your size</a></p>
</article>`;
  return page({
    path: '/cheapest-air-filter-store/',
    title: 'Cheapest Place to Buy Air Filters Online (Updated Daily)',
    description: 'Which online store sells the cheapest furnace and AC filters? We compare price per filter, shipping included, for every common size.',
    body, sample, noindex: rows.length === 0,
    schema: articleSchema('/cheapest-air-filter-store/', 'Cheapest Place to Buy Air Filters Online (Updated Daily)', 'Cheapest store'),
  });
}

// ---------- MERV 8 vs 11 vs 13, with live price differences ----------
export function mervPremiums(offers) {
  const best = cheapest(offers, (o) => ratingGroup(o.rating));
  const rows = [];
  for (const size of SIZES) {
    const g = (id) => best.get(`${size}|${id}`)?.perFilter ?? null;
    const m8 = g('merv-8-10'), m11 = g('merv-11-12'), m13 = g('merv-13-plus');
    if (m8 && (m11 || m13)) rows.push({ size, m8, m11, m13 });
  }
  return {
    rows,
    p11: median(rows.filter((r) => r.m11).map((r) => r.m11 / r.m8)),
    p13: median(rows.filter((r) => r.m13).map((r) => r.m13 / r.m8)),
  };
}

export function mervComparisonPage(offers, { sample }) {
  const { rows, p11, p13 } = mervPremiums(offers);
  const shown = rows.filter((r) => POPULAR.includes(r.size));
  const cell = (v, base) => (v ? `${money(v)}${base && v !== base ? `<span class="muted"> (+${pct(v / base)})</span>` : ''}` : '<span class="muted">–</span>');
  const premium = p11 && p13
    ? `<p class="lede">Across the ${rows.length} sizes we track, MERV 11 costs a median <b>${pct(p11)} more</b> per filter than MERV 8, and MERV 13 costs <b>${pct(p13)} more</b> (prices checked ${MONTH()}).</p>`
    : '<p class="lede">MERV 11 and 13 filters cost more per filter than MERV 8. Here is how they differ and when the extra cost is worth it.</p>';
  const body = `
<article class="wrap section prose">
  <nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a> › MERV 8 vs 11 vs 13</nav>
  <h1>MERV 8 vs MERV 11 vs MERV 13: is the upgrade worth it?</h1>
  ${premium}
  ${shown.length ? `<div class="table-wrap"><table class="simple">
    <caption>Cheapest price per filter we found today, by rating</caption>
    <thead><tr><th>Size</th><th>MERV 8–10</th><th>MERV 11–12</th><th>MERV 13+</th></tr></thead>
    <tbody>${shown.map((r) => `<tr><td><a href="/sizes/${r.size}/">${sizeLabel(r.size)}</a></td><td>${cell(r.m8)}</td><td>${cell(r.m11, r.m8)}</td><td>${cell(r.m13, r.m8)}</td></tr>`).join('')}</tbody>
  </table></div>` : ''}
  <h2>What the numbers catch</h2>
  <p>MERV ratings come from the ASHRAE 52.2 test, which measures how well a filter catches particles in three size bands. Roughly:</p>
  <ul>
    <li><b>MERV 8</b> catches most larger particles: dust, lint, pollen and mold spores.</li>
    <li><b>MERV 11</b> also catches more of the mid-sized particles: pet dander, finer dust and some smoke.</li>
    <li><b>MERV 13</b> catches a large share of the smallest particles the test measures, including much of the fine particulate in smoke.</li>
  </ul>
  <h2>When MERV 8 is enough</h2>
  <p>For most homes without pets or allergies, MERV 8 protects the equipment and keeps dust down at the lowest cost. Changing a MERV 8 filter on time often does more good than leaving a MERV 13 in too long.</p>
  <h2>When to pay for MERV 11</h2>
  <p>Pets, seasonal allergies, or a dusty home. It is usually a modest step up in price and in airflow resistance.</p>
  <h2>When MERV 13 makes sense</h2>
  <p>Wildfire smoke, asthma, or someone vulnerable at home. Denser filters restrict airflow more, especially 1-inch ones, so check that your system is rated for MERV 13. A deeper 4- or 5-inch filter gives the same rating with less resistance, if your system takes one.</p>
  <p><a class="btn" href="/sizes/">Compare MERV 8, 11 and 13 prices for your size</a></p>
  <p class="muted">Prices update daily. Last updated ${MONTH()}.</p>
</article>`;
  return page({
    path: '/guides/merv-8-vs-11-vs-13/',
    title: 'MERV 8 vs 11 vs 13: Price Difference and Which to Buy',
    description: 'How much more MERV 11 and MERV 13 air filters cost per filter than MERV 8, what each catches, and when the upgrade is worth it.',
    body, sample,
    schema: articleSchema('/guides/merv-8-vs-11-vs-13/', 'MERV 8 vs 11 vs 13: Price Difference and Which to Buy', 'MERV 8 vs 11 vs 13'),
  });
}

// ---------- Fiberglass vs pleated ----------
export function fiberglassPage(offers, { sample }) {
  // Fiberglass panels are MERV 1–4; MERV 5–7 filters are usually pleated or carbon.
  const kind = (o) => (o.rating?.system === 'MERV' && o.rating.value <= 4 ? 'glass' : ratingGroup(o.rating));
  const best = cheapest(offers, kind);
  const both = SIZES.map((size) => ({ size, glass: best.get(`${size}|glass`), pleat: best.get(`${size}|merv-8-10`) }))
    .filter((r) => r.glass && r.pleat);
  const body = `
<article class="wrap section prose">
  <nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a> › Fiberglass vs pleated</nav>
  <h1>Fiberglass vs pleated air filters</h1>
  <p class="lede">Fiberglass filters are the cheapest to buy one at a time, but they mainly protect the equipment and need changing monthly. Pleated filters (usually MERV 8 and up) catch far more dust and pollen, last longer, and in bulk packs often cost less per filter too.</p>
  <div class="table-wrap"><table class="simple">
    <thead><tr><th></th><th>Fiberglass (about MERV 1–4)</th><th>Pleated (MERV 8+)</th></tr></thead>
    <tbody>
      <tr><td>Catches</td><td>Large dust and lint</td><td>Dust, pollen, mold spores; finer particles at higher MERV</td></tr>
      <tr><td>Typical change</td><td>Every month</td><td>Every 1–3 months (1-inch)</td></tr>
      <tr><td>Airflow</td><td>Very open</td><td>More resistance as MERV rises</td></tr>
      <tr><td>Best for</td><td>Rentals, very tight budgets, systems not rated for denser filters</td><td>Most homes</td></tr>
    </tbody>
  </table></div>
  ${both.length ? `<h2>Today's prices</h2>
  <p>Because fiberglass filters are changed monthly, a year of them usually costs more than a year of pleated filters changed every three months. Cheapest price per filter we found, any pack size:</p>
  <div class="table-wrap"><table class="simple">
    <thead><tr><th>Size</th><th>Fiberglass, per filter</th><th>Pleated MERV 8, per filter</th><th>Per year (fiberglass monthly vs pleated every 3 months)</th></tr></thead>
    <tbody>${both.map((r) => `<tr><td><a href="/sizes/${r.size}/">${sizeLabel(r.size)}</a></td><td>${money(r.glass.perFilter)}</td><td>${money(r.pleat.perFilter)}</td><td>${money(r.glass.perFilter * 12)} vs ${money(r.pleat.perFilter * 4)}</td></tr>`).join('')}</tbody>
  </table></div>` : ''}
  <h2>Our take</h2>
  <p>If your system handles it, a MERV 8 pleated filter changed every three months is the usual best value. Fiberglass makes sense when you need the lowest upfront price or the system maker calls for a very open filter.</p>
  <p><a class="btn" href="/sizes/">Compare prices by size</a></p>
  <p class="muted">Last updated ${MONTH()}.</p>
</article>`;
  return page({
    path: '/guides/fiberglass-vs-pleated/',
    title: 'Fiberglass vs Pleated Air Filters: Cost Per Year Compared',
    description: 'Fiberglass vs pleated furnace filters: what each catches, how often to change them, and which costs less per year.',
    body, sample,
    schema: articleSchema('/guides/fiberglass-vs-pleated/', 'Fiberglass vs Pleated Air Filters: Cost Per Year Compared', 'Fiberglass vs pleated'),
  });
}

// ---------- 1-inch vs 2-inch vs 4-inch ----------
const DEPTHS = [1, 2, 4];

// Cheapest MERV 8–10 filter for each face size at each depth, with a monthly cost.
export function depthComparison(offers) {
  const best = cheapest(offers, (o) => ratingGroup(o.rating));
  const faces = new Map();
  for (const size of SIZES) {
    const [w, h, d] = size.split('x').map(Number);
    if (!DEPTHS.includes(d)) continue;
    const o = best.get(`${size}|merv-8-10`);
    if (!o) continue;
    const face = `${w}x${h}`;
    if (!faces.has(face)) faces.set(face, {});
    faces.get(face)[d] = { size, perFilter: o.perFilter, months: changeMonths(size), perMonth: o.perFilter / changeMonths(size) };
  }
  return [...faces].map(([face, byDepth]) => ({ face, byDepth }))
    .filter((r) => r.byDepth[1] && (r.byDepth[2] || r.byDepth[4]));
}

export function depthPage(offers, { sample }) {
  const rows = depthComparison(offers);
  const ratio = (d) => median(rows.filter((r) => r.byDepth[d]).map((r) => r.byDepth[d].perMonth / r.byDepth[1].perMonth));
  const r4 = ratio(4), r2 = ratio(2);
  const cell = (x) => (x ? `<a href="/sizes/${x.size}/">${money(x.perFilter)}</a><br><span class="muted">${money(x.perMonth)}/month</span>` : '–');
  const vs = (r) => (r == null ? '' : r < 1 ? `about ${Math.round((1 - r) * 100)}% less` : `about ${Math.round((r - 1) * 100)}% more`);
  const body = `
<article class="wrap section prose">
  <nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a> › 1-inch vs 2-inch vs 4-inch</nav>
  <h1>1-inch vs 2-inch vs 4-inch air filters</h1>
  <p class="lede">The depth has to match your filter slot, so you can't simply pick one. Thicker filters cost more each but last longer.${r4 != null ? ` On today's prices, changed every ${changeMonths('16x25x4')} months, a 4-inch MERV 8 filter costs ${vs(r4)} per month of use than a 1-inch one of the same face size; if yours lasts the full 12 months, it costs ${vs(r4 * changeMonths('16x25x4') / 12)}.` : ''}</p>
  <h2>What changes with depth</h2>
  <div class="table-wrap"><table class="simple">
    <thead><tr><th></th><th>1-inch</th><th>2-inch</th><th>4-inch (media filter)</th></tr></thead>
    <tbody>
      <tr><td>Fits</td><td>Most return grilles and furnace slots</td><td>Some furnace slots and grilles</td><td>A media cabinet next to the furnace</td></tr>
      <tr><td>Typical change</td><td>Every 1–3 months</td><td>Every 3–6 months</td><td>Every 6–12 months</td></tr>
      <tr><td>Airflow</td><td>Most resistance for a given MERV</td><td>Less</td><td>Least: more pleated media in the same face</td></tr>
      <tr><td>We count</td><td>${changeMonths('16x25x1')} months</td><td>${changeMonths('16x25x2')} months</td><td>${changeMonths('16x25x4')} months</td></tr>
    </tbody>
  </table></div>
  <p class="muted">Monthly costs below use the conservative intervals in the last row. Check your system's manual, and change sooner with pets, allergies or construction dust.</p>
  ${rows.length ? `<h2>Today's prices, MERV 8–10</h2>
  <p>Cheapest price per filter we found for each depth, any store and pack size, shipping included, and what that works out to per month of use.${r2 != null ? ` Across these sizes a 2-inch filter costs ${vs(r2)} per month than a 1-inch one.` : ''}</p>
  <div class="table-wrap"><table class="simple">
    <thead><tr><th>Face size</th>${DEPTHS.map((d) => `<th>${d}-inch</th>`).join('')}</tr></thead>
    <tbody>${rows.map((r) => `<tr><td>${r.face.replace('x', ' × ')}</td>${DEPTHS.map((d) => `<td>${cell(r.byDepth[d])}</td>`).join('')}</tr>`).join('')}</tbody>
  </table></div>` : ''}
  <h2>Can I switch to a thicker filter?</h2>
  <p>Not by just buying one: the slot or cabinet sets the depth. Going from a 1-inch slot to a 4-inch filter means an HVAC technician fitting a media cabinet, which costs a few hundred dollars installed. It can pay off over the years through less airflow resistance and, if your filters last toward 12 months, lower filter costs, but rarely in the first year.</p>
  <p>Also check the label on your current filter: "nominal" sizes like 16 × 25 × 4 are often about 3.75 inches deep in reality, and brands such as Honeywell and Lennox make cabinet-specific filters at 4–5 inches that are not interchangeable.</p>
  <p><a class="btn" href="/sizes/">Compare prices by size</a> <a href="/guides/find-your-filter-size/">How to find your size</a></p>
  <p class="muted">Last updated ${MONTH()}.</p>
</article>`;
  return page({
    path: '/guides/1-inch-vs-4-inch-air-filter/',
    title: '1-Inch vs 2-Inch vs 4-Inch Air Filters: Cost Per Month Compared',
    description: `How 1, 2 and 4-inch furnace filters differ, how long each lasts, and what each costs per month on today's prices${r4 != null ? ` (4-inch: ${vs(r4)} per month than 1-inch)` : ''}.`,
    body, sample,
    schema: articleSchema('/guides/1-inch-vs-4-inch-air-filter/', '1-Inch vs 2-Inch vs 4-Inch Air Filters: Cost Per Month Compared', '1-inch vs 2-inch vs 4-inch'),
  });
}

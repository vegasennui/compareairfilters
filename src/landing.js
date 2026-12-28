// Pages aimed at specific searches. Each one is built from the day's prices or
// answers one question; none should exist just to repeat a size page.
import { SIZES, POPULAR, parseSize, typicalActual, changeMonths } from './lib/sizes.js';
import { ratingGroup, rankOffers } from './lib/offers.js';
import { page, esc, money, sizeLabel, articleSchema } from './lib/html.js';
import { median, MONTH } from './insights.js';
import { storeLink, AFFILIATE_LINKS } from './affiliates.js';
import { SITE } from './site.js';
import { DATA_PATH } from './ai.js';

const crumbs = (label) => `<nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a> › ${label}</nav>`;
const sizeCell = (s) => `<a href="/sizes/${s}/">${sizeLabel(s)}</a>`;
const isMerv = (o, v) => o.rating?.system === 'MERV' && o.rating.value === v;
const pct = (r) => `${Math.round(Math.abs(r) * 100)}%`;
const list = (xs) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`);
const updated = () => `<p class="muted">Prices update daily. Last updated ${MONTH()}.</p>`;

function cheapestPerSize(offers) {
  const best = new Map();
  for (const o of rankOffers(offers)) if (!best.has(o.size)) best.set(o.size, o);
  return best;
}

// ---------- Cheapest MERV 8 / 11 / 13 filters, every size ----------
export const MERV_HUBS = {
  8: {
    path: '/merv-8-air-filters/',
    what: 'MERV 8 is the everyday pleated filter. It catches dust, lint, pollen and mold spores, and it is the cheapest pleated rating most stores sell.',
    who: 'It suits most homes without pets or allergies, rentals, and older systems that struggle with denser filters. If you change filters on time, MERV 8 keeps the equipment clean at the lowest yearly cost.',
    skip: 'Step up to <a href="/merv-11-air-filters/">MERV 11</a> for pets or seasonal allergies, or <a href="/merv-13-air-filters/">MERV 13</a> for smoke.',
  },
  11: {
    path: '/merv-11-air-filters/',
    what: 'MERV 11 catches what MERV 8 does plus more of the mid-sized particles, such as pet dander and finer dust.',
    who: 'It suits homes with pets, seasonal allergies or a lot of dust. Most systems that run well on MERV 8 can use MERV 11, but check your manual if airflow is already weak.',
    skip: 'If nobody has allergies, <a href="/merv-8-air-filters/">MERV 8</a> does most of the job for less. For wildfire smoke or asthma, look at <a href="/merv-13-air-filters/">MERV 13</a>.',
  },
  13: {
    path: '/merv-13-air-filters/',
    what: 'MERV 13 catches a large share of the smallest particles the MERV test measures, including much of the fine particulate in smoke.',
    who: 'It suits homes dealing with wildfire smoke, asthma, or someone more vulnerable to illness. Check that your system is rated for MERV 13 first: the filter is denser, so it restricts airflow more, especially at 1 inch deep.',
    skip: 'If your system can\'t handle it, <a href="/merv-11-air-filters/">MERV 11</a> is the usual compromise. A <a href="/guides/1-inch-vs-4-inch-air-filter/">4- or 5-inch filter</a> gives MERV 13 with less resistance if your cabinet takes one.',
  },
};

export function mervHubPage(merv, offers, { sample }) {
  const hub = MERV_HUBS[merv];
  const best = cheapestPerSize(offers.filter((o) => isMerv(o, merv)));
  const base = merv === 8 ? null : cheapestPerSize(offers.filter((o) => isMerv(o, 8)));
  const sizes = SIZES.filter((s) => best.has(s));
  const wins = {};
  for (const s of sizes) wins[best.get(s).retailer] = (wins[best.get(s).retailer] ?? 0) + 1;
  const top = Object.entries(wins).sort((a, b) => b[1] - a[1])[0];
  const popular = POPULAR.filter((s) => best.has(s) && parseSize(s).d === 1).map((s) => best.get(s).perFilter);
  const premium = base ? median(sizes.filter((s) => base.has(s)).map((s) => best.get(s).perFilter / base.get(s).perFilter)) : null;
  const row = (s) => {
    const o = best.get(s);
    return `<tr data-checked="${esc(o.checkedAt)}"><td>${sizeCell(s)}</td><td><b>${money(o.perFilter)}</b></td><td>${esc(o.retailer)}, ${o.packCount}-pack</td><td>${money(o.perFilter * 12 / changeMonths(s))}</td><td><a class="btn btn-small" href="${esc(storeLink(o))}" data-store="${esc(o.retailer)}" rel="sponsored nofollow noopener" target="_blank">View<span class="btn-store"> at ${esc(o.retailer)}</span></a></td></tr>`;
  };
  const block = (title, ds) => {
    const rows = sizes.filter((s) => ds.includes(parseSize(s).d));
    return rows.length ? `<h2>${title}</h2>
  <div class="table-wrap"><table class="simple hub-table">
    <thead><tr><th>Size</th><th>Per filter</th><th>Cheapest pack</th><th>Per year</th><th><span class="sr-only">Link</span></th></tr></thead>
    <tbody>${rows.map(row).join('')}</tbody>
  </table></div>` : '';
  };
  const body = `
<article class="wrap section">
  ${crumbs(`MERV ${merv} air filters`)}
  <h1>Cheapest MERV ${merv} air filters by size</h1>
  <p class="lede">${popular.length ? `For the most common 1-inch sizes, the cheapest MERV ${merv} filters cost <b>${money(Math.min(...popular))} to ${money(Math.max(...popular))} each</b> today.` : `Compare MERV ${merv} filters by price per filter.`}${premium ? ` That's a median ${pct(premium - 1)} more than MERV 8 in the same size.` : ''} Find your size below.</p>
  <p>${hub.what}</p>
  ${top ? `<p>Across the ${sizes.length} sizes we track, <b>${esc(top[0])}</b> has the cheapest MERV ${merv} filter in ${top[1]}. The lowest price per filter usually comes from the biggest pack, so open your size to compare smaller ones.</p>` : ''}
  ${block('1-inch filters', [1])}
  ${block('2-inch filters', [2])}
  ${block('4-inch and 5-inch filters', [4, 5])}
  <h2>Is MERV ${merv} right for your home?</h2>
  <p>${hub.who}</p>
  <p>${hub.skip} See <a href="/guides/merv-8-vs-11-vs-13/">MERV 8 vs 11 vs 13</a> for what each step up costs.</p>
  <p class="hint">Per-year cost assumes a change every ${changeMonths('16x25x1')} months for 1-inch, ${changeMonths('16x25x2')} for 2-inch and ${changeMonths('16x25x4')} for 4- and 5-inch filters. Prices include shipping where the store publishes it.</p>
  ${updated()}
</article>`;
  return page({
    path: hub.path, body, sample, noindex: !sizes.length,
    title: `Cheapest MERV ${merv} Air Filters by Size (Updated Daily)`,
    description: `The cheapest MERV ${merv} furnace and AC filter in ${sizes.length} sizes, by price per filter with shipping included.${popular.length ? ` Common 1-inch sizes from ${money(Math.min(...popular))}.` : ''}`,
    schema: articleSchema(hub.path, `Cheapest MERV ${merv} air filters by size`, `MERV ${merv} air filters`),
  });
}

// ---------- Store against store ----------
export const STORE_FACTS = {
  Filterbuy: { slug: 'filterbuy', shipping: 'Free' },
  'Nordic Pure': { slug: 'nordic-pure', shipping: 'Free to the 48 contiguous states' },
  'Discount Filters': { slug: 'discount-filters', shipping: '$5.99, free from $70' },
};
export const STORE_PAIRS = [['Filterbuy', 'Nordic Pure'], ['Filterbuy', 'Discount Filters'], ['Nordic Pure', 'Discount Filters']];
export const pairPath = (a, b) => `/compare/${STORE_FACTS[a].slug}-vs-${STORE_FACTS[b].slug}/`;

// Like for like: same size, same MERV, same number of filters in the pack.
export function matchStores(a, b, offers) {
  const key = (o) => `${o.size}|${o.rating?.system}${o.rating?.value}|${o.packCount}`;
  const index = (store) => {
    const m = new Map();
    for (const o of rankOffers(offers.filter((x) => x.retailer === store))) if (!m.has(key(o))) m.set(key(o), o);
    return m;
  };
  const A = index(a), B = index(b);
  const pairs = [...A].filter(([k]) => B.has(k)).map(([k, o]) => ({ a: o, b: B.get(k) }));
  return {
    pairs,
    winsA: pairs.filter((p) => p.a.perFilter < p.b.perFilter).length,
    winsB: pairs.filter((p) => p.b.perFilter < p.a.perFilter).length,
    ratio: median(pairs.map((p) => p.b.perFilter / p.a.perFilter)), // above 1: A is cheaper
  };
}

export function storeVsPage(a, b, offers, { sample }) {
  const { pairs, winsA, winsB, ratio } = matchStores(a, b, offers);
  const path = pairPath(a, b);
  const aWins = winsA >= winsB;
  const [win, lose, n] = aWins ? [a, b, winsA] : [b, a, winsB];
  // "X% cheaper" is measured from the dearer store: $10 against $15 is 33% cheaper, not 50%.
  const gap = ratio == null ? 0 : aWins ? 1 - 1 / ratio : 1 - ratio;
  const mine = (store) => offers.filter((o) => o.retailer === store);
  const stat = (store) => {
    const xs = mine(store);
    const mervs = [...new Set(xs.filter((o) => o.rating?.system === 'MERV').map((o) => o.rating.value))].sort((x, y) => x - y);
    const packs = [...new Set(xs.map((o) => o.packCount))].sort((x, y) => x - y);
    return { sizes: new Set(xs.map((o) => o.size)).size, mervs: list(mervs), packs: list(packs) };
  };
  const [sa, sb] = [stat(a), stat(b)];
  const lowest = (store, s, v) => rankOffers(mine(store).filter((o) => o.size === s && isMerv(o, v)))[0];
  const rows = POPULAR.flatMap((s) => [8, 11, 13].map((v) => ({ s, v, x: lowest(a, s, v), y: lowest(b, s, v) }))).filter((r) => r.x && r.y);
  const cell = (o, other) => `<td${o.perFilter < other.perFilter ? ' class="win"' : ''}>${money(o.perFilter)}<span class="muted"> · ${o.packCount}-pack</span></td>`;
  const losing = pairs.filter((p) => (aWins ? p.b.perFilter < p.a.perFilter : p.a.perFilter < p.b.perFilter));
  const exceptions = [...new Set(losing.map((p) => p.a.size))].slice(0, 6);
  const paid = [a, b].filter((s) => AFFILIATE_LINKS[s]);
  const others = STORE_PAIRS.filter((p) => pairPath(...p) !== path);
  const body = `
<article class="wrap section">
  ${crumbs(`${a} vs ${b}`)}
  <h1>${a} vs ${b}: which is cheaper?</h1>
  <p class="lede">${pairs.length ? `On ${pairs.length} identical comparisons (same size, MERV rating and pack count), <b>${win} was cheaper in ${n}</b>${gap > 0.005 ? `, by a median of ${pct(gap)} per filter across all of them` : ''}. Shipping is included.` : `We need prices from both stores to compare them.`}</p>
  <div class="table-wrap"><table class="simple">
    <caption class="sr-only">${a} and ${b} at a glance</caption>
    <thead><tr><th></th><th>${a}</th><th>${b}</th></tr></thead>
    <tbody>
      <tr><td>Cheaper, like for like</td><td>${winsA} of ${pairs.length}</td><td>${winsB} of ${pairs.length}</td></tr>
      <tr><td>Sizes we price</td><td>${sa.sizes}</td><td>${sb.sizes}</td></tr>
      <tr><td>MERV ratings we price</td><td>${sa.mervs}</td><td>${sb.mervs}</td></tr>
      <tr><td>Pack sizes we price</td><td>${sa.packs}</td><td>${sb.packs}</td></tr>
      <tr><td>Shipping</td><td>${STORE_FACTS[a].shipping}</td><td>${STORE_FACTS[b].shipping}</td></tr>
    </tbody>
  </table></div>
  ${rows.length ? `<h2>Prices in the most common sizes</h2>
  <div class="table-wrap"><table class="simple store-table">
    <caption>Cheapest price per filter at each store today, any pack size, shipping included</caption>
    <thead><tr><th>Size</th><th>Rating</th><th>${a}</th><th>${b}</th></tr></thead>
    <tbody>${rows.map((r) => `<tr><td>${sizeCell(r.s)}</td><td>MERV ${r.v}</td>${cell(r.x, r.y)}${cell(r.y, r.x)}</tr>`).join('')}</tbody>
  </table></div>` : ''}
  <h2>When ${lose} is the better buy</h2>
  <p>${exceptions.length ? `${lose} had the lower price on at least one pack in ${list(exceptions.map(sizeCell))}${new Set(losing.map((p) => p.a.size)).size > exceptions.length ? ' and other sizes' : ''}.` : `${lose} didn't beat ${win} on any identical pack we checked today.`} Stores price each size separately and run sales, so check your own size before you order.</p>
  <h2>What this doesn't tell you</h2>
  <p>We compare prices, not filter performance. We haven't lab-tested either brand; the MERV ratings are the ones each store publishes. A MERV number refers to the same test standard whichever store sells the filter.</p>
  <p>${paid.length ? `We earn a commission from ${list(paid)}${paid.length === 1 ? ` and not from ${[a, b].find((s) => s !== paid[0])}` : ''}.` : 'We don\'t earn a commission from either store.'} It doesn't affect the numbers above, which come straight from each store's prices.</p>
  <p>More comparisons: ${others.map((p) => `<a href="${pairPath(...p)}">${p[0]} vs ${p[1]}</a>`).join(' · ')} · <a href="/cheapest-air-filter-store/">every store by size</a></p>
  ${updated()}
</article>`;
  return page({
    path, body, sample, noindex: pairs.length < 10,
    title: `${a} vs ${b}: Filter Prices Compared (${MONTH()})`,
    description: `${a} vs ${b} on price per filter, shipping included.${pairs.length ? ` ${win} was cheaper in ${n} of ${pairs.length} like-for-like packs.` : ''} Checked daily across every common size.`,
    schema: articleSchema(path, `${a} vs ${b}: which is cheaper?`, `${a} vs ${b}`),
  });
}

// ---------- What air filters cost, with a calculator and open data ----------
const GROUPS = [['merv-8-10', 'MERV 8–10'], ['merv-11-12', 'MERV 11–12'], ['merv-13-plus', 'MERV 13+']];

// One row per size and rating group: the lowest and median price per filter.
export function priceSummary(offers) {
  const by = new Map();
  for (const o of offers) {
    const g = ratingGroup(o.rating);
    if (!GROUPS.some(([id]) => id === g)) continue;
    const k = `${o.size}|${g}`;
    if (!by.has(k)) by.set(k, []);
    by.get(k).push(o.perFilter);
  }
  const out = [];
  for (const size of SIZES) for (const [g, label] of GROUPS) {
    const xs = by.get(`${size}|${g}`);
    if (xs) out.push({ size, group: g, label, lowest: Math.min(...xs), median: median(xs), offers: xs.length });
  }
  return out;
}

export function pricesCsv(offers, date) {
  const rows = priceSummary(offers).map((r) => [date, r.size, r.label.replace('–', '-'), r.lowest.toFixed(2), r.median.toFixed(2), r.offers].join(','));
  return `date,size,rating,lowest_price_per_filter_usd,median_price_per_filter_usd,packs_compared\n${rows.join('\n')}\n`;
}

export const COST_PATH = '/guides/how-much-do-air-filters-cost/';
export function costPage(offers, { sample }) {
  const sum = priceSummary(offers);
  const depths = [1, 2, 4, 5].filter((d) => sum.some((r) => parseSize(r.size).d === d));
  const at = (d, g) => sum.filter((r) => parseSize(r.size).d === d && r.group === g);
  // The headline uses the sizes most homes have; rare sizes cost more and would skew it.
  const cheapest8 = cheapestPerSize(offers.filter((o) => isMerv(o, 8)));
  const common = POPULAR.filter((s) => parseSize(s).d === 1 && cheapest8.has(s));
  const one = median(common.map((s) => cheapest8.get(s).perFilter));
  const cell = (d, g) => {
    const xs = at(d, g).map((r) => r.lowest);
    return xs.length ? `<td><b>${money(median(xs))}</b><br><span class="muted">${money(Math.min(...xs))} to ${money(Math.max(...xs))}</span></td>` : '<td class="muted">–</td>';
  };
  const prices = {};
  for (const r of sum) (prices[r.size] ??= {})[r.group] = r.lowest;
  const sizes = SIZES.filter((s) => prices[s]);
  const body = `
<article class="wrap section prose">
  ${crumbs('Air filter cost')}
  <h1>How much do home air filters cost?</h1>
  <p class="lede">${one ? `In the most common sizes, a 1-inch pleated MERV 8 filter costs about <b>${money(one)}</b> if you buy the cheapest pack online, or around <b>${money(one * 12 / changeMonths('16x25x1'))} a year</b> changed every ${changeMonths('16x25x1')} months. Less common sizes cost more.` : 'What you pay depends on size, depth and MERV rating.'} These figures come from ${offers.length.toLocaleString('en-US')} prices we checked in the last 72 hours.</p>

  <h2>Air filter cost calculator</h2>
  <form class="calc" data-calc data-prices='${esc(JSON.stringify(prices))}' onsubmit="return false">
    <label>Filter size <select name="size">${sizes.map((s) => `<option value="${s}" data-months="${changeMonths(s)}"${s === '16x25x1' ? ' selected' : ''}>${sizeLabel(s)}</option>`).join('')}</select></label>
    <label>Rating <select name="group">${GROUPS.map(([id, l]) => `<option value="${id}">${l}</option>`).join('')}</select></label>
    <label>Filters in your home <input name="count" type="number" min="1" max="20" value="1" inputmode="numeric"></label>
    <label>Change every <select name="months">${[1, 2, 3, 4, 6, 9, 12].map((m) => `<option value="${m}"${m === 3 ? ' selected' : ''}>${m === 1 ? 'month' : `${m} months`}</option>`).join('')}</select></label>
    <p class="calc-out" aria-live="polite" data-out>Choose your size to see the yearly cost.</p>
  </form>

  <h2>Typical price per filter</h2>
  <p>The middle figure across every size we track, using the cheapest pack for each size, with the lowest and highest size underneath.</p>
  <div class="table-wrap"><table class="simple">
    <thead><tr><th>Depth</th>${GROUPS.map(([, l]) => `<th>${l}</th>`).join('')}</tr></thead>
    <tbody>${depths.map((d) => `<tr><td>${d}-inch</td>${GROUPS.map(([g]) => cell(d, g)).join('')}</tr>`).join('')}</tbody>
  </table></div>

  <h2>What changes the price</h2>
  <ul>
    <li><b>Pack size.</b> A 12-pack usually costs far less per filter than a 2- or 4-pack.</li>
    <li><b>MERV rating.</b> See <a href="/guides/merv-8-vs-11-vs-13/">what MERV 11 and 13 add</a> in each size.</li>
    <li><b>Depth.</b> 4- and 5-inch filters cost more each but <a href="/guides/1-inch-vs-4-inch-air-filter/">last longer</a>.</li>
    <li><b>Store.</b> The same size can cost very different amounts. See <a href="/cheapest-air-filter-store/">which store is cheapest</a>.</li>
    <li><b>Shipping.</b> Some stores ship free on everything, others only above a minimum. We include it where the store publishes it.</li>
  </ul>

  <h2>Use this data</h2>
  <p>Writers and researchers are welcome to use these figures with a link to this page. <a href="/data/air-filter-prices.csv">Download today's prices (CSV)</a>: the lowest and median price per filter for each size and rating. Questions: <a href="mailto:${SITE.email}">${SITE.email}</a>.</p>
  <p class="hint">How we collect prices: <a href="/how-we-compare/">our method</a>. In-store prices, coupons and subscriptions aren't included.</p>
  ${updated()}
</article>`;
  const schema = articleSchema(COST_PATH, 'How much do home air filters cost?', 'Air filter cost');
  schema['@graph'].push({
    '@type': 'Dataset', name: 'US home air filter prices by size and MERV rating',
    description: 'Lowest and median online price per filter, in US dollars, for common furnace and AC filter sizes and MERV rating groups. Includes shipping where the store publishes it. Updated daily.',
    url: SITE.url + COST_PATH, isAccessibleForFree: true, license: `${SITE.url}${DATA_PATH}`, dateModified: new Date().toISOString().slice(0, 10),
    creator: { '@type': 'Organization', name: SITE.name, url: `${SITE.url}/` },
    distribution: [
      { '@type': 'DataDownload', encodingFormat: 'text/csv', contentUrl: `${SITE.url}/data/air-filter-prices.csv` },
      { '@type': 'DataDownload', encodingFormat: 'application/json', contentUrl: `${SITE.url}/data/prices.json` },
    ],
  });
  return page({
    path: COST_PATH, body, sample, noindex: !sum.length, schema,
    title: `How Much Do Air Filters Cost? ${MONTH()} Prices and Calculator`,
    description: `${one ? `A common 1-inch MERV 8 filter costs about ${money(one)} online. ` : ''}See prices by size, depth and MERV rating, and work out your yearly cost.`,
  });
}

// ---------- Size chart ----------
export const CHART_PATH = '/guides/air-filter-size-chart/';
export function sizeChartPage(offers, { sample }) {
  const best = cheapestPerSize(offers.filter((o) => o.rating?.system === 'MERV' && o.rating.value >= 8));
  const table = (d) => `<h2 id="depth-${d}">${d}-inch filter sizes</h2>
  <div class="table-wrap"><table class="simple">
    <thead><tr><th>Nominal size (on the label)</th><th>Typical actual size</th><th>Pleated price from</th></tr></thead>
    <tbody>${SIZES.filter((s) => parseSize(s).d === d).map((s) => `<tr><td>${sizeCell(s)}</td><td>${typicalActual(s).replace(/ x /g, ' × ')} in</td><td>${best.has(s) ? money(best.get(s).perFilter) : '–'}</td></tr>`).join('')}</tbody>
  </table></div>`;
  const body = `
<article class="wrap section prose">
  ${crumbs('Size chart')}
  <h1>Air filter size chart: nominal and actual sizes</h1>
  <p class="lede">The ${SIZES.length} home furnace and AC filter sizes we track, with the size printed on the label, the size it usually measures, and today's lowest price per filter.</p>
  <p class="no-print">Jump to: <a href="#depth-1">1-inch</a> · <a href="#depth-2">2-inch</a> · <a href="#depth-4">4-inch</a> · <a href="#depth-5">5-inch</a> · <button type="button" class="linklike" onclick="print()">Print or save as PDF</button></p>
  <figure><img src="/img/16x25x1-air-filter-size.svg" width="360" height="320" alt="A 16x25x1 air filter with its nominal sides of 16, 25 and 1 inches and its typical actual size, 15.5 by 24.5 by 0.75 inches"><figcaption>The label shows the nominal size. The filter itself is a little smaller so it slides into the slot.</figcaption></figure>
  <h2>How to read the chart</h2>
  <p>Order by the <b>nominal</b> size. The <b>actual</b> size is what a tape measure shows: usually about half an inch less on each side and a quarter inch less in depth. Brands differ slightly, so if your slot is tight, check the actual size on the product page.</p>
  <p>The order of the first two numbers doesn't matter: 16 × 25 × 1 and 25 × 16 × 1 are the same filter. We list the smaller one first.</p>
  ${[1, 2, 4, 5].map(table).join('')}
  <p>The 5-inch sizes above are the Honeywell style. Other brands' 5-inch filters have different actual sizes and don't swap; each size page lists them.</p>
  <h2>If your size isn't here</h2>
  <p>Measure the old filter and round each side up to the nearest inch, as explained in <a href="/guides/find-your-filter-size/">how to find your filter size</a>. Several online stores cut custom sizes, usually at a higher price per filter. Don't fit a smaller filter and leave a gap: air goes around it, unfiltered.</p>
  ${updated()}
</article>`;
  return page({
    path: CHART_PATH, body, sample,
    title: 'Air Filter Size Chart: Nominal vs Actual Sizes (1, 2, 4 and 5 Inch)',
    description: `Printable chart of ${SIZES.length} furnace and AC filter sizes: the nominal size on the label, the typical actual size, and today's lowest price for each.`,
    schema: articleSchema(CHART_PATH, 'Air filter size chart: nominal and actual sizes', 'Size chart'),
  });
}

// ---------- MERV, MPR and FPR ----------
export const SCALES_PATH = '/guides/merv-vs-mpr-vs-fpr/';
export function scalesPage({ sample }) {
  const body = `
<article class="wrap section prose">
  ${crumbs('MERV vs MPR vs FPR')}
  <h1>MERV vs MPR vs FPR: conversion chart</h1>
  <p class="lede">MERV is the industry's rating. MPR is Filtrete's own scale and FPR is The Home Depot's. Use this chart to match them roughly, then check the pack: many print a MERV number as well.</p>
  <div class="table-wrap"><table class="simple">
    <thead><tr><th>MERV</th><th>MPR (Filtrete)</th><th>FPR (Home Depot)</th><th>Catches</th></tr></thead>
    <tbody>
      <tr><td><b>5</b></td><td>300</td><td>–</td><td>Lint and large dust</td></tr>
      <tr><td><b>7–8</b></td><td>600–700</td><td>4–5</td><td>Dust, pollen, mold spores</td></tr>
      <tr><td><b>10–11</b></td><td>800–1200</td><td>6–9</td><td>The above, plus pet dander and finer dust</td></tr>
      <tr><td><b>12</b></td><td>1500</td><td>9–10</td><td>More of the fine dust</td></tr>
      <tr><td><b>13</b></td><td>1900–2200</td><td>10</td><td>Much of the fine particulate in smoke</td></tr>
      <tr><td><b>14</b></td><td>2500–2800</td><td>–</td><td>More of the finest particles</td></tr>
    </tbody>
  </table></div>
  <p class="hint">Approximate. The scales measure different things, so there is no exact conversion and packs vary. Compiled from manufacturer and store listings that show both numbers. Published charts disagree by a step in places, MPR 1000 especially. If your pack prints a MERV number, use that.</p>
  <h2>What each rating measures</h2>
  <ul>
    <li><b>MERV</b> (Minimum Efficiency Reporting Value) comes from the ASHRAE 52.2 test. It scores how well a filter catches particles from 0.3 to 10 microns, so any brand can be compared with any other.</li>
    <li><b>MPR</b> (Microparticle Performance Rating) is 3M's scale for its Filtrete filters. It scores only the smallest particles, from 0.3 to 1 micron.</li>
    <li><b>FPR</b> (Filter Performance Rating) is a 4–10 scale used on filters sold at The Home Depot, with a color for each level.</li>
  </ul>
  <h2>Which number should you shop by?</h2>
  <p>MERV. It's the only one of the three used across brands, so it's the only fair way to compare a Filtrete pack with a store brand. For most homes that means <a href="/merv-8-air-filters/">MERV 8</a>, or <a href="/merv-11-air-filters/">MERV 11</a> with pets or allergies. <a href="/guides/merv-ratings/">Which MERV rating do you need?</a></p>
  <h2>Quick answers</h2>
  <p><b>What MERV is MPR 1000?</b> About MERV 10 or 11; sources differ. <b>MPR 1500?</b> About MERV 12. <b>MPR 1900?</b> About MERV 13.</p>
  <p><b>What MERV is FPR 7?</b> About MERV 10 or 11. <b>FPR 10?</b> About MERV 12 or 13, depending on the brand.</p>
  <p><a class="btn" href="/sizes/">Compare prices for your size</a></p>
  <p class="muted">Last updated ${MONTH()}.</p>
</article>`;
  return page({
    path: SCALES_PATH, body, sample,
    title: 'MERV vs MPR vs FPR: Air Filter Rating Conversion Chart',
    description: 'A simple chart matching MERV, MPR (Filtrete) and FPR (Home Depot) air filter ratings, what each one measures, and which number to shop by.',
    schema: articleSchema(SCALES_PATH, 'MERV vs MPR vs FPR: conversion chart', 'MERV vs MPR vs FPR'),
  });
}

// ---------- Which way the filter goes ----------
export const DIRECTION_PATH = '/guides/air-filter-direction/';
export function directionPage({ sample }) {
  const body = `
<article class="wrap section prose">
  ${crumbs('Filter direction')}
  <h1>Which way does an air filter go?</h1>
  <p class="lede">The arrow on the frame points <b>toward the furnace or air handler</b>, the way the air is moving. Air flows from your rooms, through the filter, to the blower.</p>
  <figure><img src="/img/air-filter-direction.svg" width="640" height="300" alt="Diagram: return air from the rooms passes through the filter toward the furnace or air handler, and the arrow on the filter points the same way"></figure>
  <h2>Where is your filter?</h2>
  <ul>
    <li><b>In a wall, ceiling or floor grille:</b> the arrow points into the duct behind it, away from the room.</li>
    <li><b>In a slot beside the furnace:</b> the arrow points toward the furnace, away from the return duct.</li>
    <li><b>In an attic air handler:</b> the arrow points into the unit.</li>
  </ul>
  <h2>If there's no arrow</h2>
  <p>Check the packaging first. On many pleated filters one side has wire mesh or extra bracing, and that supported side usually faces the blower, because the air pushes the pleats against it. Once it's in, mark the slot with an arrow so you don't have to work it out again.</p>
  <h2>Not sure which way the air flows?</h2>
  <p>With the system running, hold a tissue near the grille or the open slot. It gets pulled in the direction of the airflow, and the arrow should point the same way.</p>
  <h2>What if it's in backwards?</h2>
  <p>It's not an emergency. A backwards filter still catches some dust, but the pleats aren't supported from the right side, so airflow can suffer and the filter can bow or collapse sooner. Turn the system off, flip the filter, and replace it if it's bent or dirty.</p>
  <h2>While you have it out</h2>
  <p>Read the size off the frame and note the date. <a href="/guides/how-often-to-change/">How often to change it</a> depends mostly on depth, and you can <a href="/sizes/">compare prices for your size</a> before the next one is due.</p>
  <p class="muted">Last updated ${MONTH()}.</p>
</article>`;
  return page({
    path: DIRECTION_PATH, body, sample,
    title: 'Air Filter Direction: Which Way Does the Arrow Go?',
    description: 'The arrow on a furnace or AC filter points toward the furnace or air handler. See a diagram, what to do with no arrow, and what happens if it\'s backwards.',
    schema: articleSchema(DIRECTION_PATH, 'Which way does an air filter go?', 'Filter direction'),
  });
}

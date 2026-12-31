import { SIZES, POPULAR, MEDIA, parseSize, typicalActual, changeMonths } from './lib/sizes.js';
import { RATING_GROUPS, ratingGroup, ratingLabel, rankOffers } from './lib/offers.js';
import { page, esc, money, sizeLabel, breadcrumbs, timeAgo } from './lib/html.js';
import { series, sparkline } from './lib/history.js';
import { storeLink } from './affiliates.js';
import { sizePrices } from './ai.js';
import { cabinetSection } from './cabinet.js';

const sizePath = (s) => `/sizes/${s}/`;

// Headline prices use pleated filters (MERV 8+, or a brand rating). Cheap
// fiberglass MERV 1–7 filters are still listed but would mislead as "from" prices.
const isPleated = (o) => Boolean(o.rating) && ratingGroup(o.rating) !== 'merv-1-7';
const headline = (offers) => offers.filter(isPleated);

// Size pages open on pleated filters and show this many rows until "Show all".
export const FIRST_ROWS = 10;

function cheapestBy(offers, fn) {
  const best = new Map();
  for (const o of rankOffers(offers)) {
    const k = fn(o);
    if (!best.has(k)) best.set(k, o);
  }
  return best;
}

function sizeChip(size, best) {
  const o = best?.get(size);
  return `<a class="size-chip" href="${sizePath(size)}" data-size="${size}">
    <span class="size-chip-size">${sizeLabel(size)}</span>
    <span class="size-chip-price">${o ? `pleated from <b>${money(o.perFilter)}</b>` : 'Prices coming'}</span>
  </a>`;
}

// ---------- Home ----------
export function homePage(offers, { sample }) {
  const bestBySize = cheapestBy(headline(offers), (o) => o.size);
  const stores = new Set(offers.map((o) => o.retailer)).size;
  const others = SIZES.filter((s) => !POPULAR.includes(s));
  const body = `
<section class="hero hero-photo">
  <img class="hero-img" src="/photos/filter-change-1200.webp" srcset="/photos/filter-change-700.webp 700w, /photos/filter-change-1200.webp 1200w" sizes="(max-width: 760px) 100vw, 58vw" width="1200" height="900" fetchpriority="high" alt="Hands sliding a clean pleated filter into a return-air vent">
  <div class="wrap">
    <p class="eyebrow">Furnace, AC and HVAC filters</p>
    <h1>Find the cheapest air filter for your size.</h1>
    <p class="lede">We compare packs from different stores by what you actually pay <em>per filter</em>, shipping included where the store publishes it.</p>
    <form class="size-search" role="search" action="/sizes/" onsubmit="return false">
      <label for="size-q">Your filter size</label>
      <div class="size-search-row">
        <input id="size-q" name="q" inputmode="text" autocomplete="off" placeholder="e.g. 16x25x1" aria-describedby="size-hint">
        <button type="button" id="size-go">Compare</button>
      </div>
      <p id="size-hint" class="hint">The size is printed on the edge of the filter you have now. Width, height, then depth, in inches.</p>
      <p id="size-msg" class="hint" aria-live="polite"></p>
    </form>
    ${offers.length ? `<p class="stats"><b>${offers.length}</b> prices from <b>${stores}</b> stores, checked in the last 72 hours</p>` : ''}
  </div>
</section>

<section class="wrap section">
  <h2>Most common sizes</h2>
  <div class="size-grid">${POPULAR.map((s) => sizeChip(s, bestBySize)).join('')}</div>
  <details class="more-sizes">
    <summary>Show ${others.length} more sizes</summary>
    <div class="size-grid">${others.map((s) => sizeChip(s, bestBySize)).join('')}</div>
  </details>
</section>

<section class="wrap section how">
  <h2>How it works</h2>
  <ol class="steps">
    <li><b>Per-filter prices.</b> A 6-pack at $54 and a 4-pack at $40 are hard to compare. We divide every pack by its count so you can.</li>
    <li><b>Grouped by MERV.</b> Higher ratings catch finer particles and cost more. Compare like with like, then decide.</li>
    <li><b>Old prices hidden.</b> Every price shows when it was checked. Anything older than 72 hours or out of stock is left off.</li>
  </ol>
  <p><a href="/how-we-compare/">Read our full method</a></p>
</section>

<section class="wrap section">
  <h2>Guides and tools</h2>
  <div class="photo-cards">${[
    ['/guides/corsi-rosenthal-box-cost/', 'corsi-rosenthal-box', 900, 'DIY air cleaner cost', 'What a box fan and four MERV 13 filters cost today, and how much air they clean'],
    ['/guides/how-often-to-change/', 'new-and-used-filter', 800, 'When to change your filter', 'How long each depth lasts, and the signs it needs changing sooner'],
  ].map(([href, img, h, title, text]) => `<a class="photo-card" href="${href}"><img src="/photos/${img}-640.webp" width="1200" height="${h}" loading="lazy" alt=""><b>${title}</b><span>${text}</span></a>`).join('')}</div>
  <div class="link-cards">${[
    ['/guides/how-much-do-air-filters-cost/', 'Cost calculator', 'What filters cost, and what you\'ll spend a year'],
    ['/guides/air-filter-size-chart/', 'Size chart', 'Nominal and actual sizes, ready to print'],
    ['/cheapest-air-filter-store/', 'Cheapest store', 'Which store wins in each size'],
    ['/merv-13-air-filters/', 'Cheapest MERV 13', 'For smoke and fine particles, by size'],
    ['/merv-11-air-filters/', 'Cheapest MERV 11', 'For pets and allergies, by size'],
    ['/merv-8-air-filters/', 'Cheapest MERV 8', 'The everyday filter, by size'],
    ['/compare/filterbuy-vs-nordic-pure/', 'Filterbuy vs Nordic Pure', 'Like-for-like prices, checked daily'],
    ['/guides/merv-vs-mpr-vs-fpr/', 'MERV vs MPR vs FPR', 'Match the three rating scales'],
    ['/guides/air-filter-direction/', 'Which way it goes', 'What the arrow on the frame means'],
    ['/dehumidifiers/', 'Crawl space dehumidifiers', 'Prices compared by real capacity'],
  ].map(([href, title, text]) => `<a class="link-card" href="${href}"><b>${title}</b><span>${text}</span></a>`).join('')}</div>
</section>`;
  return page({
    path: '/',
    title: 'Compare Air Filter Prices by Size | Cheapest Per Filter',
    description: 'Compare furnace, AC and HVAC air filter prices by size and MERV rating. See the cheapest price per filter, shipping included.',
    body, sample,
    schema: { '@context': 'https://schema.org', '@graph': [
      { '@type': 'WebSite', name: 'CompareAirFilters', alternateName: 'Compare Air Filters', url: 'https://compareairfilters.com/' },
      { '@type': 'Organization', name: 'CompareAirFilters', url: 'https://compareairfilters.com/', logo: 'https://compareairfilters.com/favicon.svg', email: 'hello@compareairfilters.com' },
    ] },
  });
}

// ---------- All sizes ----------
export function sizesIndexPage(offers, { sample }) {
  const best = cheapestBy(headline(offers), (o) => o.size);
  const byDepth = [1, 2, 4, 5].map((d) => [d, SIZES.filter((s) => parseSize(s).d === d)]).filter(([, list]) => list.length);
  const body = `
<div class="wrap section">
  <nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a> › All sizes</nav>
  <h1>Air filter sizes</h1>
  <p class="lede">Pick your size to see every pack we track, cheapest per filter first.</p>
  ${byDepth.map(([d, list]) => `
  <h2>${d}-inch deep filters</h2>
  <div class="size-grid">${list.map((s) => sizeChip(s, best)).join('')}</div>`).join('')}
  <p class="hint">Don't see your size? <a href="/guides/find-your-filter-size/">How to read your filter size</a> · <a href="/guides/air-filter-size-chart/">Printable size chart</a></p>
</div>`;
  return page({
    path: '/sizes/',
    title: 'Air Filter Sizes: Compare Prices for Every Common Size',
    description: 'Every common furnace and AC filter size, with the cheapest current price per filter for each.',
    body, sample,
    schema: breadcrumbs([['Home', '/'], ['All sizes', '/sizes/']]),
  });
}

// ---------- One size ----------
function offerRow(o, { hidden, cheapest }) {
  const ship = o.shipping === null ? '<span class="muted">+ shipping</span>' : o.shipping === 0 ? 'Free shipping' : `+ ${money(o.shipping)} shipping`;
  return `<tr data-group="${ratingGroup(o.rating)}"${isPleated(o) ? ' data-pleated' : ''}${hidden ? ' hidden' : ''}>
    <td class="c-rank">${cheapest ? '<span class="badge">Cheapest</span>' : ''}</td>
    <td class="c-per"><b>${money(o.perFilter)}</b><span class="muted"> / filter</span></td>
    <td class="c-item"><span class="item-title">${esc(o.title)}</span><span class="muted">${esc(o.retailer)} · ${ratingLabel(o.rating)} · ${o.packCount}-pack</span></td>
    <td class="c-pack">${money(o.price)}<span class="muted">${ship}</span></td>
    <td class="c-checked muted"><span class="mobile-only">Checked </span>${timeAgo(o.checkedAt)}</td>
    <td class="c-go"><a class="btn" href="${esc(storeLink(o))}" data-store="${esc(o.retailer)}" rel="sponsored nofollow noopener" target="_blank">View at ${esc(o.retailer)}</a></td>
  </tr>`;
}

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

// What today's prices say about one size: the cheapest at each store, what a bigger
// pack saves, and what a higher rating costs.
export function sizeInsights(list) {
  const pleated = rankOffers(headline(list));
  if (!pleated.length) return null;
  const groups = RATING_GROUPS.filter((g) => ['merv-8-10', 'merv-11-12', 'merv-13-plus'].includes(g.id) && pleated.some((o) => ratingGroup(o.rating) === g.id));
  const find = (store, g) => pleated.find((o) => o.retailer === store && ratingGroup(o.rating) === g);
  const stores = [...new Set(pleated.map((o) => o.retailer))];
  // Pack ladder: the store and rating with the most pack sizes, cheapest first on ties.
  const ladders = new Map();
  for (const o of pleated) {
    const k = `${o.retailer}|${ratingLabel(o.rating)}`;
    if (!ladders.has(k)) ladders.set(k, new Map());
    if (!ladders.get(k).has(o.packCount)) ladders.get(k).set(o.packCount, o);
  }
  const ladder = [...[...ladders.values()].reduce((a, b) => (b.size > a.size ? b : a)).values()].sort((a, b) => a.packCount - b.packCount);
  return { groups, stores: stores.map((name) => ({ name, cells: groups.map((g) => find(name, g.id) ?? null) })), ladder };
}

function insightsSection(size, list) {
  const x = sizeInsights(list);
  if (!x) return '';
  const { groups, stores, ladder } = x;
  const low = groups.map((_, i) => Math.min(...stores.map((s) => s.cells[i]?.perFilter ?? Infinity)));
  const [small, big] = [ladder[0], ladder.at(-1)];
  const saving = ladder.length > 1 ? 1 - big.perFilter / small.perFilter : 0;
  const steps = groups.slice(1).map((g, i) => `${g.label} adds ${money(low[i + 1] - low[0])} per filter`).filter((_, i) => low[i + 1] > low[0]);
  return `<section class="wrap section">
  <h2>Cheapest ${size} filter at each store</h2>
  <div class="table-wrap"><table class="simple store-table">
    <caption>Lowest price per filter by rating, any pack size, shipping included where published</caption>
    <thead><tr><th>Store</th>${groups.map((g) => `<th>${g.label}</th>`).join('')}</tr></thead>
    <tbody>${stores.map((s) => `<tr><td>${esc(s.name)}</td>${s.cells.map((o, i) => (o ? `<td${o.perFilter === low[i] ? ' class="win"' : ''}>${money(o.perFilter)}<span class="muted"> · ${o.packCount}-pack</span></td>` : '<td class="muted">–</td>')).join('')}</tr>`).join('')}</tbody>
  </table></div>
  ${saving > 0.02 ? `<p><b>Bigger packs:</b> at ${esc(small.retailer)}, a ${ratingLabel(small.rating)} ${size} filter costs ${ladder.map((o) => `${money(o.perFilter)} in a ${o.packCount}-pack`).join(', ')}. The ${big.packCount}-pack saves ${Math.round(saving * 100)}% per filter.</p>` : ''}
  ${steps.length ? `<p><b>Higher ratings:</b> compared with the cheapest ${groups[0].label} filter in this size, ${steps.join(' and ')}. <a href="/guides/merv-8-vs-11-vs-13/">Is it worth it?</a></p>` : ''}
</section>`;
}

// 5-inch sizes: which of the look-alike filters fits which cabinet.
function fitSection(size, separate) {
  const m = MEDIA[size];
  if (!m) return '';
  const x = (t) => t.replace(/ x /g, ' × ');
  return `<section class="wrap section">
  <h2>Which ${size} filter fits your system?</h2>
  <p>Three kinds of filter are all sold as ${size}, and <b>they don't swap</b>. Check the part number or measure your old filter first. The ${separate ? 'ranked ' : ''}prices on this page are for the first one only.</p>
  <div class="table-wrap"><table class="simple">
    <thead><tr><th>Replaces</th><th>Actual size</th><th>Priced here</th></tr></thead>
    <tbody><tr><td><b>${m.fits}</b></td><td>${x(m.actual)} in</td><td>Yes</td></tr>${m.others.map(([name, actual]) => `<tr><td>${name}</td><td>${x(actual)} in</td><td>${separate && /Trion/.test(name) ? '<a href="#cabinet">Separately</a>' : 'No'}</td></tr>`).join('')}</tbody>
  </table></div>
  <p class="hint">Dimensions are the ones stores publish for each replacement filter and vary slightly by brand.</p>
</section>`;
}

export function sizePage(size, offers, { sample, history = {}, cabinet = null, now }) {
  const { w, h, d } = parseSize(size);
  const list = rankOffers(offers.filter((o) => o.size === size));
  const best = cheapestBy(list, (o) => ratingGroup(o.rating));
  const groups = RATING_GROUPS.filter((g) => best.has(g.id));
  const away = (s) => Math.abs(parseSize(s).w - w) + Math.abs(parseSize(s).h - h);
  const near = SIZES.filter((s) => s !== size && (parseSize(s).d === d) && away(s) <= 6)
    .sort((a, b) => away(a) - away(b)).slice(0, 6);
  const otherDepths = SIZES.filter((s) => s !== size && parseSize(s).w === w && parseSize(s).h === h);
  const lowest = rankOffers(headline(list))[0];
  const months = changeMonths(size);
  const cabinetTable = cabinetSection(size, cabinet, now);

  // Tabs: pleated first, then each rating, then everything.
  const pleated = headline(list);
  const view = pleated.length ? pleated : list;
  const firstRows = new Set(view.slice(0, FIRST_ROWS));
  const tabs = [
    ...(pleated.length ? [['pleated', 'Pleated, MERV 8+', pleated.length]] : []),
    ...groups.map((g) => [g.id, g.label, list.filter((o) => ratingGroup(o.rating) === g.id).length]),
    ...(pleated.length < list.length ? [['all', 'All', list.length]] : []),
  ];
  const startTab = pleated.length ? 'pleated' : 'all';
  const basic = best.get('merv-1-7');

  const table = list.length ? `
  <div class="best-cards">
    ${groups.filter((g) => !pleated.length || g.id !== 'merv-1-7').map((g) => {
      const o = best.get(g.id);
      return `<div class="best-card" data-checked="${esc(o.checkedAt)}"><p class="best-label">${g.label}</p><p class="best-note">${g.note}</p><p class="best-price">${money(o.perFilter)}<span>/filter</span></p><p class="muted">${esc(o.retailer)} · ${o.packCount}-pack</p><p class="best-year">About ${money(o.perFilter * 12 / (g.id === 'merv-1-7' && d === 1 ? 1 : months))} a year</p><a class="btn" href="${esc(storeLink(o))}" data-store="${esc(o.retailer)}" rel="sponsored nofollow noopener" target="_blank">View at ${esc(o.retailer)}</a></div>`;
    }).join('')}
  </div>

  <div class="filter-tabs" role="toolbar" aria-label="Filter by rating">
    ${tabs.map(([id, label, n]) => `<button type="button" aria-pressed="${id === startTab}" data-filter="${id}">${label} (<span data-count>${n}</span>)</button>`).join('')}
  </div>
  ${pleated.length && basic ? `<p class="hint">Basic MERV 1–7 filters start at ${money(basic.perFilter)} and have their own tab. <a href="/guides/fiberglass-vs-pleated/">Fiberglass vs pleated</a></p>` : ''}

  <div class="table-wrap">
  <table class="offers">
    <caption class="sr-only">${sizeLabel(size)} filter prices, cheapest per filter first</caption>
    <thead><tr><th class="c-rank"><span class="sr-only">Rank</span></th><th>Per filter</th><th>Pack</th><th>Pack price</th><th>Checked</th><th><span class="sr-only">Link</span></th></tr></thead>
    <tbody>${list.map((o) => offerRow(o, { hidden: !firstRows.has(o), cheapest: o === view[0] })).join('')}</tbody>
  </table>
  </div>
  <noscript><style>.offers tr[hidden] { display: revert; } .show-all { display: none; }</style></noscript>
  <p class="show-all"${view.length > FIRST_ROWS ? '' : ' hidden'}><button type="button" class="btn btn-quiet" data-first="${FIRST_ROWS}">Show all ${view.length}</button></p>
  <p class="hint">Yearly cost assumes a change every ${months} months, a typical interval for ${d}-inch pleated filters${d === 1 ? ' (fiberglass: every month)' : ''}. <a href="/guides/how-often-to-change/">How often to change</a></p>
  <p class="hint">Sorted by price per filter including shipping where the store publishes it. Prices and stock change often; the store's checkout price is final. We may earn a commission from these links. <a href="/disclosure/">Disclosure</a></p>
  ` : `<div class="empty"><h2>Prices for ${sizeLabel(size)} are on the way</h2><p>We only show prices we have checked in the last 72 hours. In the meantime, read <a href="/guides/merv-ratings/">which MERV rating you need</a>.</p></div>`;

  const trendGroup = lowest ? ratingGroup(lowest.rating) : null;
  const trend = trendGroup ? series(history, size, trendGroup, 90) : [];
  const trendLabel = RATING_GROUPS.find((g) => g.id === trendGroup)?.label;
  const lo = trend.reduce((a, p) => (!a || p.price < a.price ? p : a), null);
  const hi = trend.reduce((a, p) => (!a || p.price > a.price ? p : a), null);
  const fmtDay = (iso) => new Date(iso + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
  const historySection = trend.length >= 2 ? `<section class="wrap section price-history">
  <h2>${size} price history</h2>
  <p>Lowest ${trendLabel} price per filter on the last ${trend.length} days we checked: <b>${money(trend[trend.length - 1].price)}</b> now, lowest <b>${money(lo.price)}</b> (${fmtDay(lo.date)}), highest <b>${money(hi.price)}</b> (${fmtDay(hi.date)}).</p>
  ${sparkline(trend)}
</section>` : '';

  const faqs = [
    ...(w !== h ? [[`Is a ${size} filter the same as ${h}x${w}x${d}?`, `Yes. The first two numbers are the two sides of the face, so ${size} and ${h}x${w}x${d} are the same filter turned on its side. Only the depth, always written last, has to stay in place.`]] : []),
    [`What is the actual size of a ${size} filter?`, MEDIA[size] ? `It depends on the brand of your cabinet. The Honeywell style priced here measures about ${typicalActual(size)} inches; other ${size} filters are deeper and don't fit the same cabinet. See the table above.` : `${size} is the nominal (rounded) size. The actual size is usually a little smaller, typically about ${typicalActual(size)} inches, but it varies by brand. Check both sets of numbers on your current filter before you order.`],
    [`Which MERV rating should I buy for ${size}?`, `MERV 8 suits most homes. MERV 11 catches more pet dander and pollen. MERV 13 catches finer particles but restricts airflow more, so check that your system is rated for it. <a href="/guides/merv-ratings/">Read the MERV guide</a>.`],
    [`How often should I change a ${d}-inch filter?`, d === 1 ? 'Most makers suggest every 1 to 3 months for 1-inch filters, sooner with pets, allergies or heavy use.' : `Most makers suggest every ${d === 2 ? '3 to 6' : '6 to 12'} months for ${d}-inch filters, sooner with pets, allergies or heavy use. Follow the filter and system maker's guidance.`],
  ];

  const body = `
<div class="wrap section">
  <nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a> › <a href="/sizes/">Sizes</a> › ${sizeLabel(size)}</nav>
  <h1>${sizeLabel(size)} air filter prices</h1>
  <p class="lede" data-price-lede>${lowest ? `The cheapest pleated ${size} filter we found is <b>${money(lowest.perFilter)} per filter</b> (${ratingLabel(lowest.rating)}, ${esc(lowest.retailer)}).` : `Compare ${size} furnace and AC filter packs by price per filter.`} ${MEDIA[size] ? `For Honeywell-style cabinets: actual size ${typicalActual(size)} in. <a href="#fit">Check yours fits</a>.` : `Typical actual size: ${typicalActual(size)} in.${w !== h ? ` Also sold as ${h}x${w}x${d}.` : ''}`}</p>
  ${table}
</div>

${MEDIA[size] ? `<div id="fit">${fitSection(size, cabinetTable)}</div>` : ''}
${cabinetTable}
${insightsSection(size, list)}

${historySection}

<section class="wrap section faq">
  <h2>${size} filter questions</h2>
  <figure><img src="/img/${size}-air-filter-size.svg" width="360" height="320" loading="lazy" alt="${size} air filter: nominal size ${w} by ${h} by ${d} inches, typical actual size ${typicalActual(size)} inches"></figure>
  ${faqs.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${a}</p></details>`).join('')}
</section>

${near.length || otherDepths.length ? `<section class="wrap section">
  <h2>Related sizes</h2>
  <div class="size-grid">${[...otherDepths, ...near].map((s) => sizeChip(s, cheapestBy(headline(offers), (o) => o.size))).join('')}</div>
</section>` : ''}`;

  return page({
    path: sizePath(size),
    title: `${size} Air Filter Prices: Cheapest Per Filter${lowest ? ` from ${money(lowest.perFilter)}` : ''}`,
    description: lowest
      ? `${size} air filters from ${money(lowest.perFilter)} per filter (${ratingLabel(lowest.rating)}). Compare ${list.length} packs from ${plural(new Set(list.map((o) => o.retailer)).size, 'store')} by price per filter, shipping included. Checked daily.`
      : `Compare ${size} furnace and AC filter prices across stores by price per filter and MERV rating. Prices checked in the last 72 hours.`,
    body, sample,
    noindex: list.length === 0,
    json: sizePrices(size, list) ? `/data/sizes/${size}.json` : null,
    schema: breadcrumbs([['Home', '/'], ['Sizes', '/sizes/'], [size, sizePath(size)]]),
  });
}

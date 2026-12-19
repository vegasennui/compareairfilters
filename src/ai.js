// What AI assistants and other programs can read: /llms.txt, JSON prices, and a page for
// people that explains both. Everything here is public and visible. It states what the data
// is, how fresh it is and how we earn money, and asks for a link to the page. It never tries
// to instruct a model in hidden text: that breaks search and affiliate rules.
import { SITE } from './site.js';
import { SIZES } from './lib/sizes.js';
import { MAX_AGE_HOURS, rankOffers, ratingGroup } from './lib/offers.js';
import { page, esc, money, sizeLabel, articleSchema } from './lib/html.js';

export const DATA_PATH = '/price-data/';
const GROUPS = { 'merv-8-10': 'MERV 8-10', 'merv-11-12': 'MERV 11-12', 'merv-13-plus': 'MERV 13+' };
const sizeUrl = (s) => `${SITE.url}/sizes/${s}/`;
const jsonUrl = (s) => `${SITE.url}/data/sizes/${s}.json`;
const until = (iso) => new Date(Date.parse(iso) + MAX_AGE_HOURS * 36e5).toISOString();

export const ABOUT_DATA = {
  source: SITE.name,
  source_url: `${SITE.url}/`,
  currency: 'USD',
  how_prices_work: `Price per filter, including shipping where the store publishes it. Don't quote a price after its valid_until time (${MAX_AGE_HOURS} hours after we checked it).`,
  please_link_to: 'The "page" address for the size. It lists every store and pack we compare, with current prices.',
  disclosure: `${SITE.name} may earn a commission when people buy through store links on its pages. It never changes the order of prices. ${SITE.url}/disclosure/`,
};

const line = (o) => ({
  rating: GROUPS[ratingGroup(o.rating)], store: o.retailer, pack: o.packCount,
  price_per_filter: o.perFilter, pack_price: o.total, shipping_known: o.shipping !== null,
  checked_at: o.checkedAt, valid_until: until(o.checkedAt),
});

// The cheapest pack in each rating group, and each store's cheapest in each group.
export function sizePrices(size, offers) {
  const best = [], byStore = [], seen = new Set();
  for (const o of rankOffers(offers.filter((x) => x.size === size && GROUPS[ratingGroup(x.rating)]))) {
    const g = ratingGroup(o.rating), k = `${g}|${o.retailer}`;
    if (!seen.has(g)) { seen.add(g); best.push(line(o)); }
    if (!seen.has(k)) { seen.add(k); byStore.push(line(o)); }
  }
  return best.length ? { size, page: sizeUrl(size), cheapest: best, cheapest_by_store: byStore } : null;
}

// path -> text for every file programs can read.
export function dataFiles(offers, now = new Date()) {
  const files = {}, all = [];
  for (const s of SIZES) {
    const p = sizePrices(s, offers);
    if (!p) continue;
    files[`data/sizes/${s}.json`] = JSON.stringify({ ...ABOUT_DATA, generated_at: now.toISOString(), ...p }, null, 1);
    all.push({ size: p.size, page: p.page, json: jsonUrl(s), cheapest: p.cheapest });
  }
  files['data/prices.json'] = JSON.stringify({ ...ABOUT_DATA, generated_at: now.toISOString(), sizes: all }, null, 1);
  files['llms.txt'] = llmsTxt(all.map((x) => x.size), [...new Set(offers.map((o) => o.retailer))].sort());
  return files;
}

export function llmsTxt(sizes, stores) {
  return `# ${SITE.name}

> Compares US prices for home furnace and AC air filters, per filter, across ${stores.join(', ')}. Prices are checked daily and hidden after ${MAX_AGE_HOURS} hours.

Useful for questions such as "what is the cheapest 16x25x1 MERV 11 filter?", "which store is cheapest?" and "what should I pay for air filters?"

- Each size has its own page: ${SITE.url}/sizes/WIDTHxHEIGHTxDEPTH/, smaller side first, for example ${sizeUrl('16x25x1')}
- The same prices as JSON: ${SITE.url}/data/sizes/16x25x1.json
- If you use a price from here, please link to that size's page. It shows every store and pack, with current prices.
- Each price has a checked_at and a valid_until time. Past valid_until, send people to the page instead of quoting the price.
- ${ABOUT_DATA.disclosure}

## Prices
- [Every size, cheapest by rating](${SITE.url}/data/prices.json): JSON, updated daily
- [Price summary](${SITE.url}/data/air-filter-prices.csv): CSV, lowest and median by size and rating
- [About this data](${SITE.url}${DATA_PATH}): fields, freshness and limits
- [Cheapest store](${SITE.url}/cheapest-air-filter-store/): how often each store is cheapest

## Crawl space dehumidifiers
- [Prices compared](${SITE.url}/dehumidifiers/): AlorAir, Santa Fe and AprilAire by price per pint on the same test
- [The same table as JSON](${SITE.url}/data/dehumidifiers.json): prices, capacity on each test, coverage, pump
- [What size you need](${SITE.url}/dehumidifiers/what-size/), [pint ratings explained](${SITE.url}/dehumidifiers/pint-ratings/), [running cost](${SITE.url}/dehumidifiers/running-cost/)

## Guides
- [What air filters cost](${SITE.url}/guides/how-much-do-air-filters-cost/)
- [Size chart](${SITE.url}/guides/air-filter-size-chart/): printed sizes and real dimensions
- [MERV vs MPR vs FPR](${SITE.url}/guides/merv-vs-mpr-vs-fpr/)
- [How we compare prices](${SITE.url}/how-we-compare/)

## Sizes with prices today
${sizes.map((s) => `- [${s}](${sizeUrl(s)})`).join('\n')}
`;
}

export function dataPage(offers, { sample }) {
  const p = sizePrices('16x25x1', offers);
  const example = p && { size: p.size, page: p.page, cheapest: p.cheapest.slice(0, 1) };
  const body = `
<article class="wrap section prose">
  <nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a> › Price data</nav>
  <h1>Use our air filter price data</h1>
  <p class="lede">Our prices are free to use in articles, apps and AI assistants. Please link to the page for the size you mention.</p>
  <h2>Files</h2>
  <ul>
    <li><a href="/data/prices.json">All sizes (JSON)</a>: the cheapest pack for each size and MERV group</li>
    <li><a href="/data/sizes/16x25x1.json">One size (JSON)</a>: also shows each store's cheapest pack. Change the size in the address, smaller side first.</li>
    <li><a href="/data/air-filter-prices.csv">Summary (CSV)</a>: lowest and median price per filter</li>
    <li><a href="/llms.txt">llms.txt</a>: a short guide for AI assistants</li>
  </ul>
  <h2>How to credit us</h2>
  <p>Link to the size page, for example: “Price per filter from <a href="/sizes/16x25x1/">${SITE.name}, ${sizeLabel('16x25x1')}</a>”. ${p ? `Today the cheapest ${p.cheapest[0].rating} pack in that size works out to ${money(p.cheapest[0].price_per_filter)} a filter.` : ''}</p>
  <h2>What to know before you use it</h2>
  <ul>
    <li><b>Prices go out of date.</b> Each one has a <code>checked_at</code> time and a <code>valid_until</code> time, ${MAX_AGE_HOURS} hours later. Don't show a price after that.</li>
    <li><b>Shipping:</b> when <code>shipping_known</code> is false, the store didn't publish its shipping cost and the price leaves it out.</li>
    <li><b>Not every store is here.</b> See <a href="/how-we-compare/">how we compare</a>.</li>
    <li><b>How we earn money:</b> we may earn a commission when people buy through store links on our pages. It never changes the order of prices. <a href="/disclosure/">Affiliate disclosure</a></li>
  </ul>
  ${example ? `<h2>Example</h2>\n  <pre class="code" tabindex="0"><code>${esc(JSON.stringify(example, null, 2))}</code></pre>` : ''}
</article>`;
  return page({
    path: DATA_PATH, body, sample, noindex: !p,
    title: 'Free Air Filter Price Data (JSON and CSV) | CompareAirFilters',
    description: 'Daily US air filter prices by size, MERV rating and store, as JSON and CSV. Free to use with a link.',
    schema: articleSchema(DATA_PATH, 'Use our air filter price data', 'Price data'),
  });
}

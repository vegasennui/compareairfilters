// Build the static site into dist/.
//
//   npm run build            real prices only (what you deploy)
//   npm run build:sample     adds made-up prices to preview the design
//   --accept-price-changes   publish offers held for a big price change
import { mkdirSync, writeFileSync, readFileSync, rmSync, cpSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { SITE } from './site.js';
import { SIZES } from './lib/sizes.js';
import { loadOffers } from './lib/pipeline.js';
import { page } from './lib/html.js';
import { homePage, sizesIndexPage, sizePage } from './pages.js';
import { contentPages } from './content.js';
import { storesPage, mervComparisonPage, fiberglassPage, depthPage } from './insights.js';
import { recordDay } from './lib/history.js';
import { createHash } from 'node:crypto';
import { sizeSvg, directionSvg } from './lib/drawing.js';
import {
  MERV_HUBS, mervHubPage, STORE_PAIRS, pairPath, storeVsPage, COST_PATH, costPage, pricesCsv,
  CHART_PATH, sizeChartPage, SCALES_PATH, scalesPage, DIRECTION_PATH, directionPage,
} from './landing.js';
import { CLEANER_PATH, cleanerPage } from './cleaner.js';
import { DATA_PATH, dataPage, dataFiles } from './ai.js';
import { loadCabinet } from './cabinet.js';
import { loadDehumidifiers, dehumidifierPages, dehumidifierJson } from './dehumidifiers.js';

const sample = process.argv.includes('--sample');
const acceptChanges = process.argv.includes('--accept-price-changes');
const OUT = 'dist';

let { published, held } = loadOffers({ sample });
if (acceptChanges) {
  const ok = held.filter((o) => o.problems.every((p) => p.includes('needs review')));
  published = published.concat(ok.map(({ problems, ...o }) => o));
  held = held.filter((o) => !ok.includes(o));
}

// Price history: today's lowest prices are added before pages are drawn.
const HISTORY = 'data/history.json';
const today = new Date().toISOString().slice(0, 10);
let history = existsSync(HISTORY) ? JSON.parse(readFileSync(HISTORY, 'utf8')) : {};
if (!sample) history = recordDay(history, published, today);

rmSync(OUT, { recursive: true, force: true });
const pages = new Map();
const opts = { sample, history, cabinet: sample ? null : loadCabinet(), stores: [...new Set(published.map((o) => o.retailer))].sort() };

pages.set('/', homePage(published, opts));
pages.set('/sizes/', sizesIndexPage(published, opts));
for (const s of SIZES) pages.set(`/sizes/${s}/`, sizePage(s, published, opts));
for (const [path, html] of Object.entries(contentPages(opts))) pages.set(path, html);
pages.set('/cheapest-air-filter-store/', storesPage(published, opts));
pages.set('/guides/merv-8-vs-11-vs-13/', mervComparisonPage(published, opts));
pages.set('/guides/fiberglass-vs-pleated/', fiberglassPage(published, opts));
pages.set('/guides/1-inch-vs-4-inch-air-filter/', depthPage(published, opts));
for (const [merv, hub] of Object.entries(MERV_HUBS)) pages.set(hub.path, mervHubPage(Number(merv), published, opts));
for (const [a, b] of STORE_PAIRS) pages.set(pairPath(a, b), storeVsPage(a, b, published, opts));
pages.set(COST_PATH, costPage(published, opts));
pages.set(CLEANER_PATH, cleanerPage(published, opts));
pages.set(CHART_PATH, sizeChartPage(published, opts));
pages.set(SCALES_PATH, scalesPage(opts));
pages.set(DIRECTION_PATH, directionPage(opts));
pages.set(DATA_PATH, dataPage(published, opts));
const dehumidifiers = loadDehumidifiers();
for (const [path, html] of Object.entries(dehumidifierPages(dehumidifiers, opts))) pages.set(path, html);

for (const [path, html] of pages) {
  const file = join(OUT, path, 'index.html');
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, html);
}

writeFileSync(join(OUT, '404.html'), page({
  path: '/404', title: 'Page not found | CompareAirFilters', description: 'Page not found.', noindex: true, sample,
  body: '<div class="wrap section"><h1>Page not found</h1><p><a href="/sizes/">Browse all filter sizes</a></p></div>',
}));

const put = (path, text) => { const file = join(OUT, path); mkdirSync(dirname(file), { recursive: true }); writeFileSync(file, text); };
for (const s of SIZES) put(`img/${s}-air-filter-size.svg`, sizeSvg(s));
put('img/air-filter-direction.svg', directionSvg());
if (!sample) {
  put('data/air-filter-prices.csv', pricesCsv(published, today));
  for (const [path, text] of Object.entries(dataFiles(published))) put(path, text);
  put('data/dehumidifiers.json', dehumidifierJson(dehumidifiers));
}

// The sitemap's dates must be honest or search engines ignore them, so a page's date
// moves only when its content does ("checked 3 h ago" times don't count).
const MODIFIED = 'data/lastmod.json';
const seen = existsSync(MODIFIED) ? JSON.parse(readFileSync(MODIFIED, 'utf8')) : {};
const modified = {};
for (const [path, html] of pages) {
  const main = html.slice(html.indexOf('<title>'), html.indexOf('</main>')).replace(/<time[^>]*>.*?<\/time>/g, '').replace(/ data-checked="[^"]*"/g, '').replace(/"dateModified":"[^"]*"/g, '');
  const hash = createHash('sha256').update(main).digest('hex').slice(0, 16);
  modified[path] = seen[path]?.hash === hash ? seen[path] : { hash, date: today };
}
if (!sample) writeFileSync(MODIFIED, JSON.stringify(modified, null, 1));

// Only pages with real prices go in the sitemap; empty size pages are noindex.
const indexable = [...pages.keys()].filter((p) => !pages.get(p).includes('<meta name="robots" content="noindex">'));
writeFileSync(join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sample ? '' : indexable.map((p) => `<url><loc>${SITE.url}${p}</loc><lastmod>${modified[p].date}</lastmod></url>`).join('\n')}
</urlset>
`);
writeFileSync(join(OUT, 'robots.txt'), sample
  ? 'User-agent: *\nDisallow: /\n'
  : `User-agent: *\nAllow: /\n\nSitemap: ${SITE.url}/sitemap.xml\n`);

if (existsSync('public')) cpSync('public', OUT, { recursive: true });

// Report what was held back so someone can fix feeds or approve changes.
mkdirSync('reports', { recursive: true });
writeFileSync('reports/held-offers.json', JSON.stringify(held, null, 2));

// Remember published per-filter prices for the next build's change check.
// Held offers keep their old entry, so a held price change stays held
// until it is approved rather than slipping through on the next build.
if (!sample) {
  const file = 'data/published.json';
  const memory = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {};
  for (const o of published) memory[o.id] = { perFilter: o.perFilter, checkedAt: o.checkedAt };
  writeFileSync(file, JSON.stringify(memory, null, 2));
  writeFileSync(HISTORY, JSON.stringify(history));
}

const reasons = {};
for (const o of held) for (const p of o.problems) { const k = p.replace(/\$[\d.]+|\d+%/g, '#'); reasons[k] = (reasons[k] ?? 0) + 1; }
console.log(`Built ${pages.size} pages into ${OUT}/${sample ? ' (SAMPLE PRICES, not for deploying)' : ''}`);
console.log(`Published ${published.length} offers; held back ${held.length}.`);
for (const [r, n] of Object.entries(reasons)) console.log(`  held: ${n} × ${r}`);
if (held.length) console.log('Details: reports/held-offers.json');

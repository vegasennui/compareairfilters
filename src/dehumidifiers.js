// Crawl space dehumidifiers, ranked by price per pint of capacity on the same test.
// Specs live in dehumidifier-specs.js; AlorAir prices are collected daily.
import { readFileSync, existsSync } from 'node:fs';
import { SITE } from './site.js';
import { ALORAIR, OTHERS, REF_CHECKED, REF_MAX_DAYS, KWH_PRICE, LITERS_PER_PINT, SOURCES } from './dehumidifier-specs.js';
import { MAX_AGE_HOURS } from './lib/offers.js';
import { page, esc, breadcrumbs, timeAgo } from './lib/html.js';
import { storeLink, AFFILIATE_LINKS } from './affiliates.js';
import { MONTH, median } from './insights.js';
import { ABOUT_DATA } from './ai.js';

export const HUB = '/dehumidifiers/';
export const PATHS = {
  alorair: `${HUB}alorair/`, santaFe: `${HUB}alorair-vs-santa-fe/`, aprilaire: `${HUB}alorair-vs-aprilaire/`,
  size: `${HUB}what-size/`, ratings: `${HUB}pint-ratings/`, cost: `${HUB}running-cost/`,
};
const CARDS = [
  [HUB, 'Prices compared', 'Every model we track, by price per pint'],
  [PATHS.size, 'What size do I need?', 'Enter your square feet, see what fits'],
  [PATHS.ratings, 'Pint ratings explained', 'Why 120 pints can mean 36'],
  [PATHS.cost, 'Running cost calculator', 'What one adds to your electric bill'],
  [PATHS.alorair, 'AlorAir models compared', 'And what the model names mean'],
  [PATHS.santaFe, 'AlorAir vs Santa Fe', 'Price, capacity and warranty'],
  [PATHS.aprilaire, 'AlorAir vs AprilAire', 'Price, capacity and warranty'],
];

const PRICE_FILE = 'data/dehumidifier-prices.json';
const num = (n) => Number(n).toLocaleString('en-US');
const money = (n) => Number(n).toLocaleString('en-US', { style: 'currency', currency: 'USD' });
const whole = (n) => `$${Math.round(n)}`;
const pct = (r) => `${Math.round(r * 100)}%`;
const refDate = () => new Date(`${REF_CHECKED}T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });

// ---------- Data ----------
// Adds `price` ({ amount, checkedAt, live }) to each model, or null when we have no
// current price. Out-of-stock models keep their specs but lose their price.
export function withPrices(saved, now = new Date()) {
  const fresh = saved && (now - new Date(saved.checkedAt)) / 36e5 <= MAX_AGE_HOURS;
  const refOk = (now - new Date(`${REF_CHECKED}T00:00:00Z`)) / 864e5 <= REF_MAX_DAYS;
  const alorair = ALORAIR.map((m) => {
    const p = fresh ? saved.prices[m.id] : null;
    return { ...m, price: p?.inStock ? { amount: p.price, checkedAt: saved.checkedAt, live: true } : null };
  });
  const others = OTHERS.map((m) => ({ ...m, price: refOk ? { amount: m.ref, checkedAt: REF_CHECKED, live: false } : null }));
  return [...alorair, ...others];
}
export const loadDehumidifiers = (now) => withPrices(existsSync(PRICE_FILE) ? JSON.parse(readFileSync(PRICE_FILE, 'utf8')) : null, now);

export const perPint = (m) => (m.price ? m.price.amount / m.pints : null);
export const rank = (models) => [...models].sort((a, b) => (perPint(a) ?? 1e9) - (perPint(b) ?? 1e9) || a.pints - b.pints);
const cheapest = (models) => models.filter((m) => m.price).sort((a, b) => a.price.amount - b.price.amount)[0];
const full = (m) => `${m.brand} ${m.name}`;
const short = (m) => m.name.replace(/^Sentinel | \(.*\)$/g, ''); // "HD55S", for running text
const byId = (models, id) => models.find((m) => m.id === id);
// Dollars of electricity to remove `pints` pints at a given efficiency.
export const removalCost = (pints, eff, rate = KWH_PRICE) => (pints * LITERS_PER_PINT / eff) * rate;

// The browser removes anything marked data-checked once it is over 72 hours old.
const fade = (checkedAt, html) => `<span data-checked="${esc(checkedAt)}">${html}</span>`;
const live = (m, html) => (m.price.live ? fade(m.price.checkedAt, html) : html);
const when = (m) => (m.price.live ? `checked ${timeAgo(m.price.checkedAt)}` : `on ${refDate()}`);
const priceCell = (m) => (m.price ? live(m, `<b>${money(m.price.amount)}</b> <span class="muted">${when(m)}</span>`) : '<span class="muted">See store</span>');
const link = (m, cls = 'btn btn-small') => `<a class="${cls}" href="${esc(storeLink({ retailer: m.store, url: m.url }))}" data-store="${esc(m.store)}" data-product="${esc(m.id)}" rel="sponsored nofollow noopener" target="_blank">View at ${esc(m.store)}</a>`;
const pumpText = (m) => (m.pump ? (m.lift ? `Yes, lifts ${m.lift} ft` : 'Yes') : 'No');
const coolText = (m) => (m.cool ? `${m.cool.pints}${m.cool.at === 73 ? ' <span class="muted">at 73°F</span>' : ''}` : '<span class="muted">Not published</span>');

// ---------- Shared page parts ----------
// Says which of these stores pay us, once one does. The notice at the top of every
// page covers the site as a whole.
export function moneyNote(links = AFFILIATE_LINKS) {
  const stores = ['AlorAir', 'Sylvane'], paid = stores.filter((s) => links[s]), not = stores.filter((s) => !links[s]);
  if (!paid.length) return '';
  return `<p class="hint">We earn a commission on sales at ${paid.join(' and ')}${not.length ? `, and nothing at ${not.join(' or ')}` : ''}. It doesn't change the order or the figures, which you can check in the sources below.</p>`;
}
const sources = (keys) => `<h2>Sources</h2>\n  <ul>${keys.map((k) => `<li><a href="${esc(SOURCES[k][1])}" rel="noopener">${esc(SOURCES[k][0])}</a></li>`).join('')}</ul>`;
const more = (path) => `<h2>More on crawl space dehumidifiers</h2>
  <div class="link-cards">${CARDS.filter(([p]) => p !== path).map(([href, title, text]) => `<a class="link-card" href="${href}"><b>${title}</b><span>${text}</span></a>`).join('')}</div>`;
const freshness = () => `<p class="muted">AlorAir prices come from its crawl space store and update daily. Santa Fe and AprilAire don't publish prices, so we show Sylvane's, looked up on ${refDate()}. All are before tax and any shipping charge.</p>`;

function dehuPage({ path, crumb, title, description, h1, lede, body, src, opts, json }) {
  const trail = path === HUB ? [['Home', '/'], ['Dehumidifiers', HUB]] : [['Home', '/'], ['Dehumidifiers', HUB], [crumb, path]];
  const { '@context': context, ...crumbSchema } = breadcrumbs(trail);
  const org = { '@type': 'Organization', name: SITE.name, url: `${SITE.url}/` };
  return page({
    path, title, description, json, sample: opts.sample,
    schema: { '@context': context, '@graph': [crumbSchema, { '@type': 'Article', headline: h1, mainEntityOfPage: SITE.url + path, image: `${SITE.url}/og.png`, author: org, publisher: org }] },
    body: `
<article class="wrap section dehu-page">
  <nav class="crumbs" aria-label="Breadcrumb">${trail.map(([name, href], i) => (i === trail.length - 1 ? name : `<a href="${href}">${name}</a>`)).join(' › ')}</nav>
  <h1>${h1}</h1>
  <p class="lede">${lede}</p>
${body}
  ${moneyNote()}
  ${sources(src)}
  ${more(path)}
</article>`,
  });
}

// The comparison table. On phones each row becomes a card, labelled from data-label.
function table(models, { max = false } = {}) {
  const cols = [
    ['Price', priceCell], ['Per pint', (m) => (m.price ? live(m, `<b>${money(perPint(m))}</b>`) : '–')],
    ['Pints a day at 80°F', (m) => m.pints], ['Pints a day at 65°F', coolText],
    ...(max ? [['Advertised PPD', (m) => m.max]] : []),
    ['Covers up to', (m) => `${num(m.sqft)} sq ft`], ['Built-in pump', pumpText],
  ];
  return `<div class="table-wrap"><table class="simple dehu">
    <thead><tr><th>Model</th>${cols.map(([h]) => `<th>${h}</th>`).join('')}<th><span class="sr-only">Store</span></th></tr></thead>
    <tbody>${models.map((m) => `<tr><td class="d-name"><b>${esc(full(m))}</b></td>${cols.map(([h, f]) => `<td data-label="${h}">${f(m)}</td>`).join('')}<td class="d-go">${link(m)}</td></tr>`).join('')}</tbody>
  </table></div>`;
}

const span = (models) => {
  const xs = models.map(perPint).filter(Boolean);
  return xs.length ? `${whole(Math.min(...xs))} to ${whole(Math.max(...xs))}` : null;
};
const liveAt = (models) => models.find((m) => m.price?.live)?.price.checkedAt;

// ---------- Hub ----------
// Models whose full-replacement cover we could confirm runs five years.
const FIVE_YEAR = ['E050', 'E070', 'E080', 'C70', 'O105', 'AD110'];

export function hubPage(models, opts) {
  const ranked = rank(models), alor = models.filter((m) => m.brand === 'AlorAir'), rest = models.filter((m) => m.brand !== 'AlorAir');
  const a = span(alor), b = span(rest), top = ranked[0].price ? ranked[0] : null;
  const picks = [
    ['Up to 1,000 sq ft', 'Lowest price that covers it', cheapest(models.filter((m) => m.sqft >= 1000))],
    ['Up to 2,000 sq ft', 'Lowest price that covers it', cheapest(models.filter((m) => m.sqft >= 2000))],
    ['Built-in pump', 'Lowest price, for when the drain is higher than the unit', cheapest(models.filter((m) => m.pump))],
    ['5-year replacement', 'Lowest price with a new unit if it fails within 5 years', cheapest(models.filter((m) => FIVE_YEAR.includes(m.id)))],
  ].filter(([, , m]) => m);
  const s = byId(models, 'HD55S');
  return dehuPage({
    path: HUB, opts, json: '/data/dehumidifiers.json', src: ['energyStar', 'doe', 'alorairWarranty', 'santaFeWarranty', 'aprilaire', 'epa'],
    title: `Crawl Space Dehumidifiers: ${MONTH()} Prices Compared`,
    description: `${models.length} crawl space dehumidifiers from AlorAir, Santa Fe and AprilAire, ranked by price per pint on the same test, with coverage, pumps and warranties.`,
    h1: 'Crawl space dehumidifiers compared by price per pint',
    lede: `Brands measure “pints per day” in different ways, so the numbers they advertise can't be compared. We put ${models.length} models on the same test and divided the price by it.${a && b ? ` ${fade(liveAt(alor), `AlorAir works out at <b>${a} per pint</b>, Santa Fe and AprilAire at <b>${b}</b>.`)}` : ''}`,
    body: `
  <div class="best-cards">${picks.map(([label, note, m]) => `<div class="best-card"${m.price.live ? ` data-checked="${esc(m.price.checkedAt)}"` : ''}><p class="best-label">${label}</p><p class="best-note">${note}</p><p class="best-price">${money(m.price.amount)}</p><p class="muted">${esc(full(m))}</p><p class="best-year">${m.pints} pints a day at 80°F</p>${link(m, 'btn')}</div>`).join('')}</div>

  <h2>All ${models.length} models, cheapest per pint first</h2>
  ${table(ranked)}
  ${freshness()}

  <div class="prose">
  <h2>The advertised number is not what you get</h2>
  <p>AlorAir's “PPD” is measured at 90°F and 90% humidity. Santa Fe and AprilAire use 80°F and 60%. A crawl space is usually cooler than both, and cool air gives up less water. So the AlorAir ${short(s)}, sold as ${s.max} PPD, is a ${s.pints}-pint unit on the usual test. In the 65°F test behind its Energy Star listing it removed ${s.cool.pints} pints a day. <a href="${PATHS.ratings}">How the ratings compare</a>.</p>
  <h2>How to choose</h2>
  <ul>
    <li><b>Size.</b> Start with your square feet and how well the space is sealed. The <a href="${PATHS.size}">size calculator</a> lists what fits.</li>
    <li><b>Drainage.</b> Without a pump, water leaves by gravity, so the drain must sit lower than the unit. If yours doesn't, buy a model with a pump or add a separate condensate pump.</li>
    <li><b>Height.</b> Measure the lowest point on the way in, not only where the unit will sit. The lowest models here are 10 to 12 inches tall.</li>
    <li><b>Cold.</b> If your crawl space gets cold, check the lowest working temperature. AlorAir lists 33 to 37°F. Santa Fe lists 49°F for the Compact70 and Oasis105, and 40°F for the Advance Dry110.</li>
    <li><b>Warranty.</b> Santa Fe replaces a failed unit for five years and covers parts in the sixth. AprilAire says the same for its E050. AlorAir covers everything for two years, then only the refrigeration parts up to year six, with shipping and labor on you.</li>
  </ul>
  <h2>Before you buy one</h2>
  <p>A dehumidifier can't keep up with standing water, a leak, or bare soil. Fix drainage and cover the ground with a vapor barrier first, or you'll pay to dry air that gets wet again. The EPA advises keeping humidity below 60%. Put a cheap humidity meter in the space for a week to see whether you need a dehumidifier at all.</p>
  <h2>What this page doesn't cover</h2>
  <p>We started with three brands people often weigh up for crawl spaces. There are others. We haven't tested any of these units ourselves: the figures come from the makers and from Energy Star.${top ? ` A low price per pint, like the ${esc(full(top))}'s today, says nothing about how long a unit lasts.` : ''}</p>
  </div>`,
  });
}

// ---------- AlorAir models ----------
export function alorairPage(models, opts) {
  const list = rank(models.filter((m) => m.brand === 'AlorAir'));
  const s = byId(models, 'HD55S'), b = byId(models, 'HD55'), p = byId(models, 'HD35P'), ps = byId(models, 'HD35PS');
  return dehuPage({
    path: PATHS.alorair, crumb: 'AlorAir', opts, src: ['energyStar', 'doe', 'alorairWarranty'],
    title: `AlorAir Dehumidifiers: ${list.length} Crawl Space Models Compared`,
    description: 'AlorAir Sentinel, Galaxy and Helios crawl space dehumidifiers side by side: today\'s price, real pints per day, square feet, pump, size and weight.',
    h1: 'AlorAir crawl space dehumidifiers compared',
    lede: `${list.length} AlorAir models with today's price and their capacity on the test other brands use. The advertised “PPD” is about double that.`,
    body: `
  ${table(list, { max: true })}
  <p class="muted">Prices come from AlorAir's crawl space store and update daily, before tax and any shipping charge. WiFi versions cost more and aren't listed here. AlorAir's page for the HDi100 gives both 100 and 120 pints at 80°F, so we use the lower.</p>

  <div class="prose">
  <h2>What the model names mean</h2>
  <ul>
    <li><b>The number</b> is roughly its pints a day at 80°F and 60% humidity: the HD55 is a 53-pint unit, the HDi90 a 90-pint one.</li>
    <li><b>An “i” after HD, or a “P” after the number,</b> means a built-in pump on every model we track. The HD55, HD55S, HD90, Galaxy 60 and Helios D35 drain by gravity.</li>
    <li><b>PPD</b> in a product title is the capacity at 90°F and 90% humidity. <a href="${PATHS.ratings}">Don't compare it with other brands' numbers</a>.</li>
  </ul>
  <h2>HD55 or HD55S?</h2>
  <p>They're listed at the same size and weight. The HD55S is rated slightly higher (${s.pints} pints against ${b.pints}), covers ${num(s.sqft)} sq ft against ${num(b.sqft)}, and is the one on Energy Star's list.${s.price && b.price ? live(s, ` Today the HD55S is ${money(s.price.amount)} and the HD55 is ${money(b.price.amount)}${s.price.amount <= b.price.amount ? ', so the HD55S is the better buy' : ''}.`) : ''}</p>
  <h2>HD35P or HD35PS?</h2>
  <p>Both have a pump and the same ${p.pints}-pint rating. AlorAir lists the HD35PS as more efficient, with more airflow (${ps.cfm} CFM against ${p.cfm}), and it's the one on Energy Star's list.${p.price && ps.price ? live(ps, ` Today the HD35PS is ${money(ps.price.amount)} and the HD35P is ${money(p.price.amount)}.`) : ''}</p>
  </div>

  <h2>Size, weight and lowest temperature</h2>
  <div class="table-wrap"><table class="simple">
    <thead><tr><th>Model</th><th>Length × width × height</th><th>Weight</th><th>Airflow</th><th>Works down to</th></tr></thead>
    <tbody>${[...list].sort((x, y) => x.pints - y.pints || x.name.localeCompare(y.name)).map((m) => `<tr><td>${esc(m.name)}</td><td>${m.dims ? `${m.dims} in` : '–'}</td><td>${m.lb ? `${m.lb} lb` : '–'}</td><td>${m.cfm ? `${m.cfm} CFM` : '–'}</td><td>${m.low ? `${m.low}°F` : '–'}</td></tr>`).join('')}</tbody>
  </table></div>
  <p class="muted">As listed by AlorAir, rounded. A dash means its page doesn't say.</p>

  <div class="prose">
  <h2>Warranty</h2>
  <p>AlorAir dehumidifiers ordered since May 14, 2026 have a six-year limited warranty. For crawl space units, the first two years cover parts, labor and replacement. Years three to six cover only the compressor, condenser and evaporator, and you pay shipping and labor. Register the unit when it arrives, because otherwise the clock starts on the day it shipped. It isn't transferable.</p>
  </div>`,
  });
}

// ---------- AlorAir against one other brand ----------
const pairPrice = (x, y) => (x.price && y.price ? live(x, ` The ${short(x)} costs ${money(x.price.amount)}, the ${y.name} ${money(y.price.amount)}.`) : '');
const VERSUS = {
  santaFe: {
    brand: 'Santa Fe', pair: ['HD55S', 'C70'], src: ['energyStar', 'santaFeC70', 'santaFeWarranty', 'alorairWarranty'],
    why: (x, y) => `The ${y.name} is Santa Fe's low-height crawl space model. We pair it with the closest AlorAir that has a 65°F test result.`,
    other: () => [
      '<b>You want a longer, simpler warranty.</b> Santa Fe replaces a failed unit for five years and covers parts in the sixth. AlorAir\'s full cover lasts two years.',
      '<b>You want a finer filter.</b> The Compact70 comes with a MERV 13 filter. The HD55S has a MERV 1, which protects the machine but barely cleans the air.',
      '<b>You want the maker\'s own cool-air figures.</b> Santa Fe publishes capacity at 65°F for all three models here. AlorAir\'s pages don\'t, though three of its models here have an Energy Star result.',
    ],
    alor: (x, y, pumps, n) => [
      `<b>Price comes first.</b>${pairPrice(x, y)}`,
      `<b>You need a built-in pump.</b> ${pumps} of the ${n} AlorAir models here have one (not the HD55S; its pump version is the HD55P). Santa Fe sells its pump separately.`,
      `<b>Your crawl space gets cold.</b> AlorAir rates the ${short(x)} down to ${x.low}°F, Santa Fe the ${y.name} down to ${y.low}°F.`,
    ],
  },
  aprilaire: {
    brand: 'AprilAire', pair: ['G85P', 'E070'], src: ['energyStar', 'doe', 'aprilaire', 'alorairWarranty'],
    why: (x, y) => `The ${y.name} is a common AprilAire choice for crawl spaces. We pair it with the AlorAir that covers about the same area. We found no 65°F result for either.`,
    other: () => [
      '<b>You want a longer full warranty.</b> AprilAire replaces a failed E050 for five years and covers parts in the sixth. Sylvane lists five-year replacement for the E070 and E080. AlorAir\'s full cover lasts two years.',
      '<b>The opening is tiny.</b> The E050 is only 10 inches wide and 10 inches tall.',
      '<b>It will dry the house too.</b> The E080 and E100 are whole-home units that can connect to your ducts.',
    ],
    alor: (x, y, pumps, n) => [
      `<b>Price comes first.</b>${pairPrice(x, y)}`,
      `<b>You need a built-in pump.</b> ${pumps} of the ${n} AlorAir models here have one, including the ${short(x)}. With AprilAire it's a separate purchase.`,
      `<b>You want the weight and lowest temperature before you buy.</b> AprilAire's shop page for the ${y.name} leaves them out.`,
    ],
  },
};

export function versusPage(key, models, opts) {
  const v = VERSUS[key], path = PATHS[key], [x, y] = v.pair.map((id) => byId(models, id));
  const theirs = models.filter((m) => m.brand === v.brand), ours = models.filter((m) => m.brand === 'AlorAir');
  const a = median(ours.map(perPint).filter(Boolean)), b = median(theirs.map(perPint).filter(Boolean));
  const cool65 = (m, f) => (m.cool?.at === 65 ? f(m.cool) : '<span class="muted">Not published</span>');
  const rows = [
    ['Price', priceCell],
    ['Price per pint', (m) => (m.price ? live(m, `<b>${money(perPint(m))}</b>`) : '–')],
    ['Pints a day at 80°F, 60% humidity', (m) => m.pints],
    ['Pints a day at 65°F, 60% humidity', (m) => cool65(m, (c) => `${c.pints} <span class="muted">(${c.by})</span>`)],
    ['Liters removed per kWh at 65°F', (m) => cool65(m, (c) => c.eff)],
    ['Covers up to', (m) => `${num(m.sqft)} sq ft`],
    ['Built-in pump', pumpText],
    ['Length × width × height', (m) => `${m.dims} in`],
    ['Weight', (m) => (m.lb ? `${m.lb} lb` : '<span class="muted">Not published</span>')],
    ['Works down to', (m) => (m.low ? `${m.low}°F` : '<span class="muted">Not published</span>')],
  ];
  const saving = x.price && y.price ? y.price.amount - x.price.amount : 0;
  const per1000 = (m) => Math.round(m.pints / m.sqft * 1000);
  return dehuPage({
    path, crumb: `AlorAir vs ${v.brand}`, opts, src: v.src,
    title: `AlorAir vs ${v.brand} Crawl Space Dehumidifiers Compared`,
    description: `AlorAir and ${v.brand} crawl space dehumidifiers compared on the same test: price per pint, capacity, coverage, pump, size and what each warranty covers.`,
    h1: `AlorAir vs ${v.brand} crawl space dehumidifiers`,
    lede: a && b ? fade(liveAt(ours), `AlorAir typically costs about <b>${whole(a)} per pint</b> of daily capacity, ${v.brand} about <b>${whole(b)}</b>. ${v.brand} gives you a longer full warranty.`) : `AlorAir costs less for the same capacity. ${v.brand} gives you a longer full warranty.`,
    body: `
  <div class="prose">
  <h2>${short(x)} vs ${esc(y.name)}</h2>
  <p>${v.why(x, y)}</p>
  <div class="table-wrap"><table class="simple versus">
    <thead><tr><td></td><th scope="col">AlorAir ${esc(x.name)}</th><th scope="col">${esc(full(y))}</th></tr></thead>
    <tbody>${rows.map(([h, f]) => `<tr><th scope="row">${h}</th><td>${f(x)}</td><td>${f(y)}</td></tr>`).join('')}
    <tr><td></td><td>${link(x)}</td><td>${link(y)}</td></tr></tbody>
  </table></div>
  ${saving > 0 ? `<p>${live(x, `The AlorAir costs ${money(saving)} less here.${saving >= x.price.amount ? ' That is enough to buy a second one if the first fails.' : ''}`)}</p>` : ''}

  <h2>Choose ${v.brand} if</h2>
  <ul>${v.other().map((t) => `<li>${t}</li>`).join('')}</ul>
  <h2>Choose AlorAir if</h2>
  <ul>${v.alor(x, y, ours.filter((m) => m.pump).length, ours.length).map((t) => `<li>${t}</li>`).join('')}</ul>

  <h2>Two traps when you compare them</h2>
  <p><b>Pints.</b> AlorAir's product titles give capacity at 90°F and 90% humidity, so the ${short(x)} is sold as ${x.max} PPD. ${v.brand}'s numbers are for milder air. On the same test the ${short(x)} is ${x.pints} pints and the ${y.name} is ${y.pints}. <a href="${PATHS.ratings}">More on pint ratings</a>.${key === 'aprilaire' ? ' AprilAire doesn\'t say which test the E050\'s 50 pints comes from. We assume the usual one.' : ''}</p>
  <p><b>Square feet.</b> The brands size differently. By their own figures, AlorAir allows ${per1000(x)} pints for every 1,000 sq ft with the ${short(x)}, and ${v.brand} allows ${per1000(y)} with the ${y.name}. ${per1000(x) > per1000(y) ? 'A bigger coverage claim can mean a better-sealed space was assumed, not a stronger machine.' : ''} Compare pints first and square feet second.</p>
  </div>

  <h2>Both ranges, cheapest per pint first</h2>
  ${table(rank([...ours, ...theirs]))}
  ${freshness()}`,
  });
}

// ---------- What size ----------
// Santa Fe publishes coverage for tight, moderate and loose sealing. The other brands
// give one figure, so we scale theirs by the Compact70's ratios and say so.
const C70 = OTHERS.find((m) => m.id === 'C70').sealed;
export const SEAL = C70.map((s) => Math.round(s / C70[0] * 100) / 100);
export const coverage = (m, level) => m.sealed?.[level] ?? Math.round(m.sqft * SEAL[level] / 50) * 50;

export function sizePageDehu(models, opts) {
  const data = models.map((m) => ({ name: full(m), pints: m.pints, covers: [0, 1, 2].map((l) => coverage(m, l)), pump: m.pump, price: m.price?.amount ?? null, live: m.store === 'AlorAir', store: m.store, id: m.id, url: storeLink({ retailer: m.store, url: m.url }) }));
  const at = liveAt(models);
  const bands = [1000, 1500, 2000, 2500, 3000];
  const cell = (m) => (m ? `${esc(full(m))}<br>${priceCell(m)}` : '<span class="muted">None here</span>');
  return dehuPage({
    path: PATHS.size, crumb: 'What size', opts, src: ['santaFeC70', 'epa'],
    title: 'What Size Dehumidifier for a Crawl Space? Square Foot Calculator',
    description: 'Enter your crawl space square feet and how well it is sealed to see which dehumidifiers cover it, cheapest first, with today\'s prices.',
    h1: 'What size dehumidifier does a crawl space need?',
    lede: 'It depends on the floor area and on how much damp air gets in. Enter both to see which models cover it, cheapest first.',
    body: `
  <form class="calc" data-dehu-size data-models='${esc(JSON.stringify(data))}' onsubmit="return false">
    ${at ? `<span hidden data-checked="${esc(at)}" data-live></span>` : ''}
    <label>Floor area in square feet <input name="area" type="number" min="100" max="20000" step="50" value="1500" inputmode="numeric"></label>
    <label>How well sealed? <select name="seal"><option value="0">Well: full liner, vents closed</option><option value="1" selected>Partly: ground covered</option><option value="2">Poorly: open vents or gaps</option></select></label>
    <label>Where is the drain? <select name="pump"><option value="">Lower than the unit</option><option value="1">Higher, so it needs a pump</option></select></label>
    <div class="calc-out" aria-live="polite" data-out>Enter your square feet to see what fits.</div>
  </form>

  <div class="prose">
  <h2>Quick guide for a well-sealed crawl space</h2>
  <div class="table-wrap"><table class="simple">
    <thead><tr><th>Floor area</th><th>Lowest price that covers it</th><th>With a built-in pump</th></tr></thead>
    <tbody>${bands.map((b) => `<tr><td>Up to ${num(b)} sq ft</td><td>${cell(cheapest(models.filter((m) => m.sqft >= b)))}</td><td>${cell(cheapest(models.filter((m) => m.sqft >= b && m.pump)))}</td></tr>`).join('')}</tbody>
  </table></div>
  ${freshness()}

  <h2>How we work it out</h2>
  <p>We use each maker's own coverage figure. Santa Fe gives three for the Compact70: ${num(C70[0])} sq ft if the space is tightly sealed, ${num(C70[1])} if moderately and ${num(C70[2])} if loosely. Most models have only one figure, so for those we take ${pct(SEAL[1])} of it for a partly sealed space and ${pct(SEAL[2])} for a poorly sealed one, the same drop as the Compact70.</p>
  <p>Treat the answer as a starting point. Go a size up if the space is very damp, if you live somewhere humid, or if the ceiling is high.</p>

  <h2>Is bigger better?</h2>
  <p>A bigger unit costs more to buy, but it dries the space faster and then switches off. Too small is the worse mistake, because it runs all day and may never catch up. See <a href="${PATHS.cost}">what one costs to run</a>.</p>
  <h2>What humidity to set</h2>
  <p>The EPA advises keeping indoor humidity below 60%, and ideally between 30% and 50%. Drying a crawl space far below 50% mostly adds to the electric bill, so try 50% first.</p>
  </div>`,
  });
}

// ---------- Pint ratings ----------
export function ratingsPage(models, opts) {
  const s = byId(models, 'HD55S');
  const tested = models.filter((m) => m.cool?.at === 65);
  const toCool = median(tested.map((m) => m.cool.pints / m.pints));
  const toUsual = median(models.filter((m) => m.max).map((m) => m.pints / m.max));
  const bars = [['90°F, 90% humidity', 'The number in the product title', s.max], ['80°F, 60% humidity', 'The test most makers quote', s.pints], ['65°F, 60% humidity', 'The federal test for portable units', s.cool.pints]];
  const each = (m) => (m.price ? m.price.amount / m.cool.pints : 1e9);
  return dehuPage({
    path: PATHS.ratings, crumb: 'Pint ratings', opts, src: ['doe', 'energyStar', 'santaFeC70'],
    title: 'Dehumidifier Pint Ratings Explained: PPD, AHAM, Saturation, DOE',
    description: `Why one dehumidifier can be ${s.max}, ${s.pints} and ${s.cool.pints} pints at once, and how to compare brands that use different tests.`,
    h1: 'Dehumidifier pint ratings, explained',
    lede: `The same machine can be a ${s.max}-pint, a ${s.pints}-pint or a ${s.cool.pints}-pint dehumidifier. All three are true. They're measured in different air.`,
    body: `
  <figure class="bars">
    <figcaption>AlorAir ${esc(s.name)}: pints removed in a day, on three tests</figcaption>
    ${bars.map(([air, note, n]) => `<div class="bar-row"><p><b>${air}</b><span>${note}</span></p><div class="bar-track"><div class="bar" style="width:${(n / s.max * 100).toFixed(1)}%"></div></div><p class="bar-value"><b>${n}</b> pints</p></div>`).join('')}
  </figure>

  <div class="prose">
  <h2>The tests you'll see</h2>
  <div class="table-wrap"><table class="simple">
    <thead><tr><th>Test air</th><th>What it's called</th><th>Where you'll see it</th></tr></thead>
    <tbody>
      <tr><td>90°F, 90%</td><td>Saturation, or “max PPD”</td><td>AlorAir's product titles</td></tr>
      <tr><td>80°F, 60%</td><td>AHAM</td><td>Santa Fe and AprilAire models, and AlorAir's spec tables</td></tr>
      <tr><td>73°F, 60%</td><td>Federal test for whole-home units</td><td>Energy Star listings for ducted models</td></tr>
      <tr><td>65°F, 60%</td><td>Federal test for portable units</td><td>Energy Star listings for portable models, and Santa Fe's spec sheets</td></tr>
    </tbody>
  </table></div>
  <p>Warm, humid air holds far more water, so any dehumidifier collects more of it. That's why the number falls as the test air gets cooler and drier.</p>

  <h2>Quick conversions</h2>
  <ul>
    <li>From a 90°F “PPD” to the usual 80°F rating, multiply by about <b>${toUsual.toFixed(2)}</b>.</li>
    <li>From the 80°F rating to a 65°F space, multiply by about <b>${toCool.toFixed(2)}</b>.</li>
  </ul>
  <p>These are the middle values for the models we track. Use a model's real figure when there is one.</p>

  <h2>Which number should you use?</h2>
  <p>To compare brands, use 80°F and 60% humidity, because nearly every maker gives it. To judge what you'll get in a cool crawl space, use the 65°F figure. Ignore the 90°F one.</p>
  </div>

  <h2>Models with a 65°F result</h2>
  <div class="table-wrap"><table class="simple">
    <thead><tr><th>Model</th><th>90°F, 90%</th><th>80°F, 60%</th><th>65°F, 60%</th><th>Price per pint at 65°F</th><th>65°F figure from</th></tr></thead>
    <tbody>${[...tested].sort((a, b) => each(a) - each(b)).map((m) => `<tr><td>${esc(full(m))}</td><td>${m.max ?? '–'}</td><td>${m.pints}</td><td><b>${m.cool.pints}</b></td><td>${m.price ? live(m, money(each(m))) : '–'}</td><td>${m.cool.by}</td></tr>`).join('')}</tbody>
  </table></div>
  ${freshness()}`,
  });
}

// ---------- Running cost ----------
export function costPageDehu(models, opts) {
  const tested = models.filter((m) => m.cool).sort((a, b) => a.cool.at - b.cool.at || b.cool.eff - a.cool.eff);
  const month = (m, pints) => removalCost(pints, m.cool.eff) * 365 / 12;
  const s = byId(models, 'HD55S'), o = byId(models, 'O105');
  const nonstop = removalCost(s.cool.pints, s.cool.eff);
  const save = month(s, 20) - month(o, 20);
  const gap = s.price && o.price ? o.price.amount - s.price.amount : 0;
  return dehuPage({
    path: PATHS.cost, crumb: 'Running cost', opts, src: ['energyStar', 'doe', 'eia', 'santaFeC70'],
    title: 'Cost to Run a Crawl Space Dehumidifier: Electricity Calculator',
    description: `About ${whole(month(s, 20))} a month in electricity when removing 20 pints a day. Work out yours by model, moisture and electric rate.`,
    h1: 'What a crawl space dehumidifier costs to run',
    lede: `Expect around <b>${whole(month(s, 20))} a month</b> while it removes 20 pints of water a day, at the US average of ${(KWH_PRICE * 100).toFixed(1)}¢ per kWh. How much water gets in matters more than which model you buy.`,
    body: `
  <form class="calc" data-dehu-cost onsubmit="return false">
    <label>Model <select name="model">${tested.map((m) => `<option value="${m.cool.eff}" data-most="${m.cool.pints}"${m.id === 'HD55S' ? ' selected' : ''}>${esc(full(m))}</option>`).join('')}</select></label>
    <label>Pints removed a day <input name="pints" type="number" min="1" max="120" value="20" inputmode="numeric"></label>
    <label>Months used a year <input name="months" type="number" min="1" max="12" value="6" inputmode="numeric"></label>
    <label>Electric rate (¢ per kWh) <input name="rate" type="number" min="1" max="100" step="0.1" value="${(KWH_PRICE * 100).toFixed(1)}" inputmode="decimal"></label>
    <p class="calc-out" aria-live="polite" data-out>About ${whole(month(s, 20))} a month.</p>
  </form>
  <p class="hint">To find your pints, run the drain hose into a bucket for a day. A gallon is 8 pints.</p>

  <h2>Cost by model</h2>
  <div class="table-wrap"><table class="simple">
    <thead><tr><th>Model</th><th>Tested at</th><th>Liters per kWh</th><th>10 pints a day</th><th>20 pints a day</th><th>30 pints a day</th></tr></thead>
    <tbody>${tested.map((m) => `<tr><td>${esc(full(m))}</td><td>${m.cool.at}°F</td><td>${m.cool.eff}</td>${[10, 20, 30].map((p) => `<td>${p > m.cool.pints ? '<span class="muted">Over its capacity</span>' : `${money(month(m, p))} a month`}</td>`).join('')}</tr>`).join('')}</tbody>
  </table></div>
  <p class="muted">Don't compare a 65°F result with a 73°F one: warmer air is easier to dry. The Santa Fe figures are its own. The rest are Energy Star's.</p>

  <div class="prose">
  <h2>If it never switches off</h2>
  <p>Running non-stop at 65°F, the AlorAir ${short(s)} removes ${s.cool.pints} pints a day and uses about ${(nonstop / KWH_PRICE).toFixed(1)} kWh, or ${money(nonstop)} a day. If yours runs like that for weeks, water may be getting in faster than it can dry. Look for a leak, open vents or bare soil before you buy a bigger one.</p>
  <h2>Does a more efficient model pay for itself?</h2>
  <p>Rarely. The Santa Fe ${o.name} is the most efficient model here at 65°F. At 20 pints a day it saves about ${money(save)} a month over the AlorAir ${short(s)}.${gap > 0 ? live(s, ` It costs ${money(gap)} more, so at six months a year the electricity alone would take about ${Math.round(gap / (save * 6))} years to pay that back.`) : ''} Buy it for its capacity or warranty, not for the electric bill.</p>
  <h2>Why Energy Star's yearly figure looks low</h2>
  <p>Energy Star lists the ${short(s)} at 379 kWh a year, about ${whole(379 * KWH_PRICE)}. By our math that assumes roughly 1,100 hours of running, or three hours a day. A damp crawl space can need far more in summer.</p>
  </div>`,
  });
}

// path -> html for every page in this section.
export function dehumidifierPages(models, opts) {
  return {
    [HUB]: hubPage(models, opts), [PATHS.alorair]: alorairPage(models, opts),
    [PATHS.santaFe]: versusPage('santaFe', models, opts), [PATHS.aprilaire]: versusPage('aprilaire', models, opts),
    [PATHS.size]: sizePageDehu(models, opts), [PATHS.ratings]: ratingsPage(models, opts), [PATHS.cost]: costPageDehu(models, opts),
  };
}

// The same table for programs, next to the filter price files.
export function dehumidifierJson(models, now = new Date()) {
  return JSON.stringify({
    source: ABOUT_DATA.source, page: SITE.url + HUB, currency: 'USD', generated_at: now.toISOString(),
    how_to_read: 'price_per_pint is the price divided by pints_80f_60rh. Don\'t quote a price after its valid_until time.',
    please_link_to: SITE.url + HUB, disclosure: ABOUT_DATA.disclosure,
    models: rank(models).map((m) => ({
      brand: m.brand, model: m.name, store: m.store,
      price: m.price?.amount ?? null, price_per_pint: m.price ? Math.round(perPint(m) * 100) / 100 : null, checked_at: m.price?.checkedAt ?? null,
      valid_until: m.price ? new Date(Date.parse(m.price.checkedAt) + (m.price.live ? MAX_AGE_HOURS * 36e5 : REF_MAX_DAYS * 864e5)).toISOString() : null,
      pints_80f_60rh: m.pints, pints_90f_90rh: m.max ?? null, pints_cool_test: m.cool?.pints ?? null, cool_test_temp_f: m.cool?.at ?? null,
      liters_per_kwh_cool_test: m.cool?.eff ?? null, max_sqft: m.sqft, built_in_pump: m.pump,
    })),
  }, null, 1);
}

// What a do-it-yourself box-fan air cleaner costs to build, from the day's MERV 13 prices
// and the clean-air output measured in two published studies.
import { rankOffers, ratingLabel } from './lib/offers.js';
import { page, esc, money, sizeLabel, articleSchema } from './lib/html.js';
import { MONTH } from './insights.js';
import { storeLink } from './affiliates.js';
import { SITE } from './site.js';

export const CLEANER_PATH = '/guides/corsi-rosenthal-box-cost/';
const EPA_STUDY = 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9828579/';
const BOX_STUDY = 'https://www.medrxiv.org/content/10.1101/2022.01.09.22268972v1.full';
const EPA_HOWTO = 'https://www.epa.gov/emergencies-iaq/diy-air-cleaner-reduce-wildfire-smoke-indoors-infographics';
const EPA_SIZING = 'https://www.epa.gov/indoor-air-quality-iaq/guide-air-cleaners-home';
const BRAND_NOTE = 'https://encycla.com/Corsi-Rosenthal_Cube';
const EPA_SAFETY = 'https://www.epa.gov/air-research/research-diy-air-cleaners-reduce-wildfire-smoke-indoors';
const ext = (href, text) => `<a href="${href}" target="_blank" rel="noopener">${text}</a>`;
export const FAN = 25;

// cadr: clean air delivery rate in cubic feet a minute on high, as measured. The 4-inch
// figure is the study's 123% gain over its 111.2 baseline. need: [size, how many].
export const DESIGNS = [
  { id: 'one', name: 'One 1-inch filter', how: 'taped to the fan', need: [['20x20x1', 1]], cadr: 111 },
  { id: 'shroud', name: 'One 1-inch filter and a shroud', how: 'a cardboard ring on the fan', need: [['20x20x1', 1]], cadr: 156 },
  { id: 'thick', name: 'One 4-inch filter', how: 'taped to the fan', need: [['20x20x4', 1]], cadr: 248 },
  { id: 'wedge', name: 'Two 1-inch filters', how: 'in a wedge, with a shroud', need: [['20x20x1', 2]], cadr: 263 },
  { id: 'box', name: 'Four 1-inch filters', how: 'the Corsi-Rosenthal box, with a shroud', need: [['20x20x1', 4]], cadr: 401 },
  { id: 'five', name: 'Five 2-inch filters', how: 'the box with a filter underneath too', need: [['20x20x2', 3], ['16x20x2', 2]], cadr: 600, to: 850, other: true },
];

// EPA's table asks for 65 cfm per 100 square feet with an 8-foot ceiling.
export const room = (cadr) => Math.floor(cadr / 0.65 / 10) * 10;

// Filters come in packs, so the cheapest way to get n is the lowest total, not the lowest
// price each. One exception: if up to 25% more money buys at least twice as many filters,
// that's the pack to get (a single filter often costs nearly as much as four, shipped).
export function cheapestSet(offers, size, n) {
  const sets = offers.filter((o) => o.size === size && o.rating?.system === 'MERV' && o.rating.value === 13 && o.total)
    .map((o) => { const packs = Math.ceil(n / o.packCount); return { offer: o, packs, total: Math.round(packs * o.total * 100) / 100, spare: packs * o.packCount - n }; })
    .sort((a, b) => a.total - b.total || b.spare - a.spare);
  const low = sets[0];
  return low ? sets.find((s) => s.total <= low.total * 1.25 && s.spare + n >= 2 * (low.spare + n)) ?? low : null;
}

export function builds(offers) {
  return DESIGNS.map((d) => {
    const sets = d.need.map(([size, n]) => ({ size, n, ...cheapestSet(offers, size, n) }));
    // used: the cost of only the filters in the build, for comparing designs fairly.
    const used = sets.every((s) => s.offer) ? sets.reduce((t, s) => t + s.total * s.n / (s.n + s.spare), 0) : null;
    return { ...d, sets, used, filters: sets.every((s) => s.offer) ? Math.round(sets.reduce((t, s) => t + s.total, 0) * 100) / 100 : null, spare: sets.reduce((t, s) => t + (s.spare ?? 0), 0) };
  });
}

const rate = (d) => (d.to ? `${d.cadr} to ${d.to}` : String(d.cadr));

export function cleanerPage(offers, { sample }) {
  const all = builds(offers), priced = all.filter((d) => d.filters), box = all.find((d) => d.id === 'box'), one = all.find((d) => d.id === 'one');
  // The calculator can hold any one store's filters; '' is the cheapest of them all.
  const stores = [...new Set(offers.filter((o) => o.rating?.system === 'MERV' && o.rating.value === 13 && o.total && DESIGNS.some((d) => d.need.some(([s]) => s === o.size))).map((o) => o.retailer))].sort();
  const perStore = new Map([['', all], ...stores.map((s) => [s, builds(offers.filter((o) => o.retailer === s))])]);
  const choice = (d) => Object.fromEntries([...perStore].flatMap(([s, list]) => {
    const b = list.find((x) => x.id === d.id);
    return b.filters ? [[s, { filters: b.filters, spare: b.spare, from: [...new Set(b.sets.map((x) => x.offer.retailer))].join(' and ') }]] : [];
  }));
  const per = (d) => (d.used + FAN) / d.cadr;
  const comparable = priced.filter((d) => !d.other).sort((a, b) => per(a) - per(b));
  const buy = (size) => rankOffers(offers.filter((o) => o.size === size && o.rating?.system === 'MERV' && o.rating.value === 13)).slice(0, 4);
  const pack = (o) => `<tr><td><b>${money(o.perFilter)}</b></td><td>${esc(o.retailer)} ${o.packCount}-pack<br><span class="muted">${ratingLabel(o.rating)}, ${money(o.total ?? o.price)}${o.shipping === null ? ' plus shipping' : ' with shipping'}</span></td><td><a class="btn btn-small" href="${esc(storeLink(o))}" data-store="${esc(o.retailer)}" rel="sponsored nofollow noopener" target="_blank">View at ${esc(o.retailer)}</a></td></tr>`;
  const shop = [['20x20x1', 'for a four-filter box, a wedge or a single filter'], ['20x20x2', 'the depth in the five-filter study'], ['20x20x4', 'for one thick filter']].map(([size, use]) => [size, use, buy(size)]).filter(([, , list]) => list.length);
  const body = `
<article class="wrap section prose">
  <nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a> › DIY air cleaner cost</nav>
  <h1>Corsi-Rosenthal box cost: what a DIY air cleaner takes to build today</h1>
  <p class="lede">${box.filters ? `Four MERV 13 filters cost <b>${money(box.filters)}</b> today at the cheapest store we track. With a ${money(FAN).replace('.00', '')} box fan, the whole thing is about <b>${money(box.filters + FAN)}</b>.` : 'A box fan, four MERV 13 filters, cardboard and tape.'} EPA researchers measured this design cleaning 401 cubic feet of air a minute, more than three times what one filter on a fan did.</p>
  <figure><img src="/photos/corsi-rosenthal-box-1200.webp" srcset="/photos/corsi-rosenthal-box-640.webp 640w, /photos/corsi-rosenthal-box-1200.webp 1200w" sizes="(max-width: 780px) 94vw, 720px" width="1200" height="900" fetchpriority="high" alt="A homemade air cleaner: four pleated 20 by 20 inch filters taped into a cube, with a box fan on top blowing upward and a cardboard ring around the fan"><figcaption>Illustration: four filters make the sides, the fan sits on top blowing up, and the cardboard ring is the shroud.</figcaption></figure>

  <h2>Work out your cost</h2>
  <form class="calc" data-cleaner data-builds='${esc(JSON.stringify(priced.map((d) => ({ id: d.id, by: choice(d), rate: rate(d), room: room(d.cadr) }))))}' onsubmit="return false">
    <label>Design <select name="design">${priced.map((d) => `<option value="${d.id}"${d.id === 'box' ? ' selected' : ''}>${d.name}, ${d.how}</option>`).join('')}</select></label>
    <label>Filters from <select name="store"><option value="">Cheapest store</option>${stores.map((s) => `<option>${esc(s)}</option>`).join('')}</select></label>
    <label>Price of your fan ($) <input name="fan" type="number" min="0" max="300" step="1" value="${FAN}" inputmode="decimal"></label>
    <label>Filter changes a year <input name="changes" type="number" min="0" max="24" step="1" value="2" inputmode="numeric"></label>
    <p class="calc-out" aria-live="polite" data-out>${priced.length ? 'Choose a design to see the cost.' : 'We have no current MERV 13 prices. They come back as soon as we can read the stores again.'}</p>
  </form>

  <h2>Every design compared</h2>
  ${comparable.length > 1 ? `<p>Per unit of clean air, the best buy today is <b>${comparable[0].name.toLowerCase()}</b> (${comparable[0].how}), at ${money(per(comparable[0]))} for each cubic foot a minute. ${one.filters ? `One plain filter on a fan costs ${money(per(one))}.` : ''} That counts a ${money(FAN).replace('.00', '')} fan and only the filters in the build.</p>` : ''}
  <div class="table-wrap"><table class="simple tight">
    <thead><tr><th>Design</th><th>Clean air, cubic ft a minute</th><th>Room size</th><th>Filters today</th><th>Cost per cubic ft</th></tr></thead>
    <tbody>${all.map((d) => `<tr><td><b>${d.name}</b><br><span class="muted">${d.how}</span></td><td>${rate(d)}${d.other ? ' *' : ''}</td><td>${room(d.cadr)} sq ft</td><td>${d.filters ? `<b>${money(d.filters)}</b>${d.spare ? `<br><span class="muted">${d.spare} left over</span>` : ''}` : '–'}</td><td>${d.filters ? money(per(d)) : '–'}</td></tr>`).join('')}</tbody>
  </table></div>
  <p class="hint">Clean air figures are for the fan on high with new filters. The first five come from ${ext(EPA_STUDY, 'one EPA study')} that used simulated wildfire smoke. * The five-filter box was measured by ${ext(BOX_STUDY, 'a different team')} with a different fan and method, so don't compare it directly with the others; the cost uses its low figure. Room sizes follow ${ext(EPA_SIZING, "EPA's sizing table")} for 8-foot ceilings. Filters come in packs, so “Filters today” is the price of a whole pack.</p>

  <h2>Cheapest MERV 13 filters for a box fan</h2>
  ${shop.map(([size, use, list]) => `<h3>${sizeLabel(size)}, ${use}</h3>
  <div class="table-wrap"><table class="simple"><thead><tr><th>Per filter</th><th>Pack</th><th></th></tr></thead><tbody>${list.map(pack).join('')}</tbody></table></div>
  <p><a href="/sizes/${size}/">All ${sizeLabel(size)} prices</a></p>`).join('')}

  ${stores.includes('Filterbuy') ? `<p class="note"><b>Before you pick Filterbuy:</b> ${ext(BRAND_NOTE, 'one box-building guide')}, in notes from 2021, says several independent testers found its MERV 13 filters didn't perform as expected. Filterbuy says they meet the MERV 13 standard, and we found no published lab test that settles it. You can price another brand in the calculator above. Filterbuy pays us nothing; Nordic Pure pays us a commission.</p>` : ''}

  <h2>What makes the biggest difference</h2>
  <ul>
    <li><b>Add the shroud.</b> A cardboard ring that covers the corners of the fan raised output 40% in the EPA study, for nothing.</li>
    <li><b>Use more filter area.</b> Two filters beat one by 137%, and four beat one by 261%.</li>
    <li><b>Use deeper filters.</b> A 4-inch filter more than doubled the output of a 1-inch one.</li>
    <li><b>Change dirty filters.</b> With filters heavily loaded with smoke, the study found the cleaner was almost completely ineffective. In smoke season, buy a spare set.</li>
  </ul>
  <h2>Build it safely</h2>
  <p>EPA says to use only a certified box fan with a UL or ETL mark, 2012 model or newer, because those have added safety features. It explains the overheating tests on ${ext(EPA_SAFETY, 'its research page')}. For the steps, follow ${ext(EPA_HOWTO, "EPA's illustrated instructions")}, which also show how to cut the shroud. Point the arrows on the filters toward the inside of the box.</p>
  <p>The box is named for Richard Corsi, the engineer who suggested the idea in 2020, and Jim Rosenthal, who built the first one.</p>

  <h2>Use these figures</h2>
  <p>You're welcome to quote this page or its table with a link. The filter prices refresh every day, and you can <a href="/data/air-filter-prices.csv">download them (CSV)</a>. Questions or a correction: <a href="mailto:${SITE.email}">${SITE.email}</a>.</p>
  <p class="muted">Prices update daily. Last updated ${MONTH()}. Study figures checked December 2026.</p>
</article>`;
  const schema = articleSchema(CLEANER_PATH, 'Corsi-Rosenthal box cost: what a DIY air cleaner takes to build today', 'DIY air cleaner cost');
  schema['@graph'].at(-1).image = `${SITE.url}/photos/corsi-rosenthal-box-1200.webp`;
  return page({
    path: CLEANER_PATH, body, sample, schema,
    title: 'Corsi-Rosenthal Box Cost: DIY Air Cleaner Price Calculator',
    description: `${box.filters ? `Four MERV 13 filters cost ${money(box.filters)} today. ` : ''}Compare six box-fan air cleaner designs by cost, clean air output and room size, with daily filter prices.`,
  });
}

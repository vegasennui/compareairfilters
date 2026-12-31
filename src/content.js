import { SITE } from './site.js';
import { page, articleSchema } from './lib/html.js';

// Guides and policy pages. Plain HTML so they are easy to edit.
const UPDATED = 'December 2026';

function article(path, crumb, title, description, html, opts) {
  const body = `
<article class="wrap section prose">
  <nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a> › ${crumb}</nav>
  ${html}
  <p class="muted">Last updated ${UPDATED}.</p>
</article>`;
  return page({ path, title, description, body, ...opts, schema: articleSchema(path, title, crumb) });
}

export function contentPages(opts) {
  const stores = opts.stores?.length ? opts.stores : null;
  return {
    '/guides/merv-ratings/': article('/guides/merv-ratings/', 'MERV guide',
      'MERV Ratings Explained: Which Air Filter Rating Do You Need?',
      'What MERV 8, 11 and 13 mean, how MPR and FPR compare, and how to pick a home air filter rating without hurting airflow.', `
<h1>Which MERV rating do you need?</h1>
<p class="lede">MERV (Minimum Efficiency Reporting Value) is a 1–16 scale from the ASHRAE 52.2 test standard. Higher numbers catch smaller particles, but they also cost more and can restrict airflow.</p>
<div class="table-wrap"><table class="simple">
<thead><tr><th>Rating</th><th>Good for</th><th>Trade-off</th></tr></thead>
<tbody>
<tr><td><b>MERV 1–4</b></td><td>Protecting the equipment from large dust and lint</td><td>Does little for the air you breathe</td></tr>
<tr><td><b>MERV 5–8</b></td><td>Most homes: dust, pollen, mold spores</td><td>The usual best value</td></tr>
<tr><td><b>MERV 9–12</b></td><td>Pets, allergies, finer dust</td><td>Costs more; check your system can handle it</td></tr>
<tr><td><b>MERV 13–16</b></td><td>Smoke, very fine particles, some bacteria</td><td>Most airflow resistance; not every home system is designed for it</td></tr>
</tbody></table></div>
<h2>Can a higher MERV hurt my system?</h2>
<p>It can. A denser filter makes the blower work harder, especially if the filter is left in too long. If you want MERV 13, check your system's manual or ask an HVAC technician whether it is rated for it. Deeper 4- or 5-inch filters spread the air over more material and are often easier on airflow at high ratings.</p>
<h2>MPR and FPR are brand scales</h2>
<p>Filtrete uses MPR (Microparticle Performance Rating) and The Home Depot uses FPR (Filter Performance Rating). Neither has an official conversion to MERV, so we list them in their own group instead of guessing. Many packs print a MERV rating as well; when they do, we use it. Our <a href="/guides/merv-vs-mpr-vs-fpr/">MERV vs MPR vs FPR chart</a> shows the rough match.</p>
<h2>Our suggestion</h2>
<p>Start with MERV 8 unless you have pets, allergies or smoke nearby. Changing a cheap MERV 8 filter on time usually does more good than leaving an expensive MERV 13 in for too long.</p>
<p>For live price differences between ratings, see <a href="/guides/merv-8-vs-11-vs-13/">MERV 8 vs 11 vs 13</a>. To shop by rating: <a href="/merv-8-air-filters/">cheapest MERV 8</a>, <a href="/merv-11-air-filters/">MERV 11</a> and <a href="/merv-13-air-filters/">MERV 13</a> by size.</p>
<p><a class="btn" href="/sizes/">Compare prices by size</a></p>`, opts),

    '/guides/find-your-filter-size/': article('/guides/find-your-filter-size/', 'Find your size',
      'How to Find Your Air Filter Size (Nominal vs Actual)',
      'Where to find the size on your furnace or AC filter, what nominal and actual size mean, and how to measure if the label is missing.', `
<h1>How to find your air filter size</h1>
<p class="lede">Your size is printed on the cardboard edge of the filter you have now, written as width × height × depth in inches, for example <b>16 × 25 × 1</b>.</p>
<h2>Nominal vs actual size</h2>
<p>The big number on the label is the <b>nominal</b> size: rounded to the nearest inch. The real, <b>actual</b> size is usually about half an inch smaller on each face and a quarter inch thinner, so a 16 × 25 × 1 filter often measures about 15.5 × 24.5 × 0.75. Shops sell by nominal size, so that is the one to search for. Brands differ slightly, so if your fit is tight, compare the actual size too.</p>
<h2>If the label is missing</h2>
<ol>
<li>Turn the system off and slide the filter out. It usually sits in the return-air grille on a wall or ceiling, or in a slot next to the furnace or air handler.</li>
<li>Measure width, height and depth with a tape measure.</li>
<li>Round each number <b>up</b> to the nearest inch. 15.5 × 24.5 × 0.75 becomes 16 × 25 × 1.</li>
</ol>
<h2>Width or height first?</h2>
<p>It doesn't matter: 16 × 25 × 1 and 25 × 16 × 1 are the same filter. We list the smaller number first. The <a href="/guides/air-filter-size-chart/">size chart</a> lists every common size with its usual actual size.</p>
<h2>Is it 4 or 5 inches deep?</h2>
<p>Be careful with thick filters. Several brands sell filters labeled 16 × 25 × 5 or 20 × 25 × 5 that measure differently and don't fit each other's cabinets. Match the part number on the old filter, or its actual size. See <a href="/sizes/16x25x5/">which 16 × 25 × 5 fits which system</a>.</p>
<h2>Fit it the right way round</h2>
<p>Filters have an arrow on the edge. It points the way the air flows: toward the furnace or blower, away from the return grille. No arrow? See <a href="/guides/air-filter-direction/">which way an air filter goes</a>.</p>
<p><a class="btn" href="/sizes/">Compare prices for your size</a></p>`, opts),

    '/guides/how-often-to-change/': article('/guides/how-often-to-change/', 'How often to change',
      'How Often to Change Your Air Filter (1-Inch vs 4-Inch)',
      'How often to replace 1-inch, 2-inch and 4–5-inch home air filters, and the signs a filter needs changing sooner.', `
<h1>How often should you change your air filter?</h1>
<p class="lede">Follow the filter maker's instructions first. As a rough guide:</p>
<figure><img src="/photos/new-and-used-filter-1200.webp" srcset="/photos/new-and-used-filter-640.webp 640w, /photos/new-and-used-filter-1200.webp 1200w" sizes="(max-width: 780px) 94vw, 720px" width="1200" height="800" alt="A new white pleated filter beside a used one whose pleats are packed with grey dust"><figcaption>Illustration: a new filter, and one left in far too long.</figcaption></figure>
<div class="table-wrap"><table class="simple">
<thead><tr><th>Filter depth</th><th>Typical change interval</th></tr></thead>
<tbody>
<tr><td>1 inch</td><td>Every 1–3 months</td></tr>
<tr><td>2 inch</td><td>Every 3–6 months</td></tr>
<tr><td>4–5 inch</td><td>Every 6–12 months</td></tr>
</tbody></table></div>
<p>Is a thicker filter cheaper per month? See <a href="/guides/1-inch-vs-4-inch-air-filter/">1-inch vs 2-inch vs 4-inch filters</a>, priced daily.</p>
<h2>Change it sooner if</h2>
<ul>
<li>You have pets, allergies, or smoke or construction dust nearby.</li>
<li>The system runs constantly during a hot summer or cold winter.</li>
<li>The filter looks grey and clogged when you hold it up to the light.</li>
</ul>
<h2>Buying in bulk</h2>
<p>If you change a 1-inch filter every two months you will use about six a year, which is why 6- and 12-packs are usually the cheapest per filter. Our size pages compare every pack by price per filter, and the <a href="/guides/how-much-do-air-filters-cost/">cost calculator</a> works out what you'll spend in a year.</p>
<p><a class="btn" href="/sizes/">Compare packs by size</a></p>`, opts),

    '/how-we-compare/': article('/how-we-compare/', 'How we compare',
      'How We Compare Air Filter Prices',
      'How CompareAirFilters collects, checks and ranks air filter prices.', `
<h1>How we compare prices</h1>
<ol>
<li><b>We collect prices</b> from store product feeds supplied through affiliate networks, and from the public product pages of stores that allow it. We check prices every day.</li>
<li><b>We read each listing</b> for its size, MERV (or MPR/FPR) rating and pack count.</li>
<li><b>We calculate price per filter:</b> pack price plus shipping, where the store publishes shipping, divided by the number of filters.</li>
<li><b>We rank cheapest first</b> within each size. Commission never changes the order. Pages open on pleated filters (MERV 8 and up), the type most homes use; basic MERV 1–7 filters have their own tab.</li>
</ol>
${stores ? `<h2>Stores we compare</h2>
<p>Right now: ${stores.join(', ')}. We add stores as we confirm we can check their prices reliably.</p>
` : ''}<h2>What we leave out</h2>
<ul>
<li>Prices not checked in the last 72 hours.</li>
<li>Items listed as out of stock.</li>
<li>Listings where we can't read the size or pack count with confidence.</li>
<li>Prices that changed sharply since our last check, until we have confirmed them.</li>
</ul>
<h2>Cabinet filters at FiltersFast</h2>
<p>On five cabinet sizes, such as <a href="/sizes/20x25x4/">20x25x4</a>, we also list AprilAire or Trion Air Bear filters from FiltersFast by part number. They are kept out of the rankings because FiltersFast shows its shipping charge for small orders only at checkout. We price them as the smallest order that ships free.</p>
<h2>Dehumidifiers</h2>
<p>We rank <a href="/dehumidifiers/">crawl space dehumidifiers</a> by price per pint of daily capacity at 80°F and 60% humidity. AlorAir prices are read from its store every day and hidden after 72 hours. Santa Fe and AprilAire don't publish prices, so we look theirs up at Sylvane by hand and show the date.</p>
<h2>Limits</h2>
<p>Prices can change between our check and your visit, and some stores add tax or shipping at checkout. The price at the store's checkout is the one that counts. Coupons, subscriptions and membership prices are not included unless a store lists them as the regular price.</p>
<p>Spotted a wrong price? Email <a href="mailto:${SITE.email}">${SITE.email}</a>.</p>`, opts),

    '/disclosure/': article('/disclosure/', 'Affiliate disclosure',
      'Affiliate Disclosure | CompareAirFilters', 'How CompareAirFilters earns money.', `
<h1>Affiliate disclosure</h1>
<p>${SITE.name} is free to use. When you click a store link and buy something, the store may pay us a commission. You pay the same price either way.</p>
<p>Commissions never affect how we rank prices: offers are always sorted by price per filter. Stores cannot pay to appear higher.</p>
${SITE.amazonAssociate ? '<p>As an Amazon Associate we earn from qualifying purchases.</p>' : ''}
<p>Questions: <a href="mailto:${SITE.email}">${SITE.email}</a></p>`, opts),

    '/privacy/': article('/privacy/', 'Privacy',
      'Privacy Policy | CompareAirFilters', 'What information CompareAirFilters collects.', `
<h1>Privacy policy</h1>
<p>We don't ask for your name, email or any account. ${SITE.gaMeasurementId ? 'We use Google Analytics to count visits.' : 'This site sets no cookies of its own.'}</p>
<h2>What is collected</h2>
<ul>
<li><b>Server logs.</b> Our hosting provider keeps standard request logs (such as IP address, browser type and page requested) for security and reliability.</li>
${SITE.gaMeasurementId ? `<li><b>Google Analytics.</b> It tells us which pages people visit, roughly where visitors are, what device they use, how they found us and which store links they click. It sets cookies (named <code>_ga</code> and <code>_ga_…</code>) to tell repeat visits apart. Advertising features are turned off, and in the European Economic Area, the UK and Switzerland it runs without cookies. Read <a href="https://policies.google.com/technologies/partner-sites">how Google uses this data</a>, or block it with <a href="https://tools.google.com/dlpage/gaoptout">Google's opt-out add-on</a>.</li>` : ''}
<li><b>Store links.</b> When you click through to a store, that store and its affiliate network may set cookies to record that you came from us. Their own privacy policies apply.</li>
</ul>
<p>If we add ${SITE.gaMeasurementId ? 'an email list' : 'analytics or an email list'}, we will update this page first.</p>
<p>Contact: <a href="mailto:${SITE.email}">${SITE.email}</a></p>`, opts),

    '/about/': article('/about/', 'About',
      'About CompareAirFilters: Who We Are and How We Work', 'CompareAirFilters checks air filter prices daily and ranks them by price per filter. How it works, how it earns money, and how to reach us.', `
<h1>About ${SITE.name}</h1>
<p>Air filters are a small, repeat purchase that's surprisingly hard to shop for. Pack sizes differ, shipping is often hidden until checkout, and the same filter can cost twice as much in one store as in another.</p>
<p>${SITE.name} does one thing: shows what each filter really costs, size by size, so you can buy the right one for less.</p>
<h2>How we work</h2>
<ul>
<li><b>Prices come from the stores.</b> Software reads them from store pages and feeds, then works out the price per filter with shipping. Our <a href="/how-we-compare/">method</a> explains what we include and leave out.</li>
<li><b>Nobody can pay to rank higher.</b> Lists are sorted by price, including stores that pay us nothing. See <a href="/disclosure/">how we earn money</a>.</li>
<li><b>We compare prices, not performance.</b> We don't lab-test filters. Ratings are the ones each store publishes.</li>
</ul>
<p>The photos on our pages are illustrations made with AI. They don't show any product we compare.</p>
<h2>Writing about air filters?</h2>
<p>You're welcome to use our figures with a link. Start with <a href="/guides/how-much-do-air-filters-cost/">what air filters cost</a>, which has a daily price file to download.</p>
<p>Found a wrong price or a size we should add? Tell us and we'll look at it.</p>
<p>Contact: <a href="mailto:${SITE.email}">${SITE.email}</a></p>`, opts),
  };
}

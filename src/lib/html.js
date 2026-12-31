import { SITE } from '../site.js';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const money = (n) => `$${Number(n).toFixed(2)}`;
export const sizeLabel = (size) => size.replace(/x/g, ' × ');

const NAV = [
  ['/sizes/', 'All sizes'],
  ['/guides/air-filter-size-chart/', 'Size chart'],
  ['/guides/merv-ratings/', 'MERV guide'],
  ['/cheapest-air-filter-store/', 'Cheapest store'],
  ['/guides/how-much-do-air-filters-cost/', 'Cost calculator'],
  ['/dehumidifiers/', 'Dehumidifiers'],
];

const FOOTER = [
  ['Compare prices', [
    ['/sizes/', 'All sizes'], ['/merv-8-air-filters/', 'Cheapest MERV 8'], ['/merv-11-air-filters/', 'Cheapest MERV 11'], ['/merv-13-air-filters/', 'Cheapest MERV 13'],
    ['/cheapest-air-filter-store/', 'Cheapest store'], ['/compare/filterbuy-vs-nordic-pure/', 'Filterbuy vs Nordic Pure'],
    ['/compare/filterbuy-vs-discount-filters/', 'Filterbuy vs Discount Filters'], ['/compare/nordic-pure-vs-discount-filters/', 'Nordic Pure vs Discount Filters'],
  ]],
  ['Guides', [
    ['/guides/how-much-do-air-filters-cost/', 'What filters cost'], ['/guides/air-filter-size-chart/', 'Size chart'], ['/guides/find-your-filter-size/', 'Find your size'],
    ['/guides/merv-ratings/', 'Which MERV?'], ['/guides/merv-8-vs-11-vs-13/', 'MERV 8 vs 11 vs 13'], ['/guides/merv-vs-mpr-vs-fpr/', 'MERV vs MPR vs FPR'],
    ['/guides/fiberglass-vs-pleated/', 'Fiberglass vs pleated'], ['/guides/1-inch-vs-4-inch-air-filter/', '1 vs 2 vs 4 inch'],
    ['/guides/how-often-to-change/', 'How often to change'], ['/guides/air-filter-direction/', 'Which way it goes'],
    ['/guides/corsi-rosenthal-box-cost/', 'DIY air cleaner cost'],
  ]],
  ['Crawl space dehumidifiers', [
    ['/dehumidifiers/', 'Prices compared'], ['/dehumidifiers/what-size/', 'What size you need'], ['/dehumidifiers/pint-ratings/', 'Pint ratings explained'],
    ['/dehumidifiers/running-cost/', 'Running cost'], ['/dehumidifiers/alorair/', 'AlorAir models'],
    ['/dehumidifiers/alorair-vs-santa-fe/', 'AlorAir vs Santa Fe'], ['/dehumidifiers/alorair-vs-aprilaire/', 'AlorAir vs AprilAire'],
  ]],
  ['This site', [['/about/', 'About'], ['/how-we-compare/', 'How we compare'], ['/price-data/', 'Price data'], ['/disclosure/', 'Disclosure'], ['/privacy/', 'Privacy']]],
];

// Structured data for a guide: breadcrumb plus article.
export function articleSchema(path, headline, crumb) {
  const { '@context': context, ...trail } = breadcrumbs([['Home', '/'], [crumb, path]]);
  const org = { '@type': 'Organization', name: SITE.name, url: `${SITE.url}/` };
  return { '@context': context, '@graph': [trail, { '@type': 'Article', headline, mainEntityOfPage: SITE.url + path, image: `${SITE.url}/og.png`, author: org, publisher: org }] };
}

const LOGO = `<svg width="28" height="28" viewBox="0 0 32 32" aria-hidden="true"><rect x="2" y="2" width="28" height="28" rx="7" fill="var(--accent)"/><path d="M8 11c3-2 5 2 8 0s5-2 8 0M8 16c3-2 5 2 8 0s5-2 8 0M8 21c3-2 5 2 8 0s5-2 8 0" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/></svg>`;

// Google Analytics, on the live domain only so local previews aren't counted.
// Ad features are off everywhere. Where the law asks for consent first (EEA, UK,
// Switzerland), analytics cookies stay off too and Google gets cookieless pings.
const CONSENT_REGIONS = 'AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE IS LI NO GB CH'.split(' ');
export function analyticsTag(id = SITE.gaMeasurementId) {
  if (!id) return '';
  if (!/^G-[A-Z0-9]+$/.test(id)) throw new Error(`Not a Google Analytics measurement ID: ${id}`);
  const ads = { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' };
  return `<script>
if (location.hostname === '${new URL(SITE.url).hostname}') {
  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { dataLayer.push(arguments); };
  gtag('consent', 'default', ${JSON.stringify({ ...ads, analytics_storage: 'granted' })});
  gtag('consent', 'default', ${JSON.stringify({ ...ads, analytics_storage: 'denied', region: CONSENT_REGIONS })});
  gtag('js', new Date());
  gtag('config', '${id}', { allow_google_signals: false, allow_ad_personalization_signals: false });
  document.head.append(Object.assign(document.createElement('script'), { async: true, src: 'https://www.googletagmanager.com/gtag/js?id=${id}' }));
}
</script>`;
}

export function page({ path, title, description, body, sample = false, noindex = false, schema = null, json = null }) {
  const canonical = SITE.url + path;
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${canonical}">
${json && !sample ? `<link rel="alternate" type="application/json" href="${json}">` : ''}
${noindex || sample ? '<meta name="robots" content="noindex">' : ''}
${path === '/' ? `<meta name='impact-site-verification' value='${SITE.impactVerification}'>` : ''}
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${canonical}">
<meta property="og:type" content="website">
<meta property="og:image" content="${SITE.url}/og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/styles.css">
${sample ? '' : analyticsTag()}
${schema ? `<script type="application/ld+json">${JSON.stringify(schema).replace(/</g, '\\u003c')}</script>` : ''}
</head>
<body>
${sample ? '<div class="sample-banner" role="note"><strong>Preview with sample prices.</strong> These stores and prices are made up for testing the design.</div>' : ''}
<header class="site-header">
  <div class="wrap header-inner">
    <a class="brand" href="/">${LOGO}<span>Compare<b>AirFilters</b></span></a>
    <nav aria-label="Main">${NAV.map(([href, label]) => `<a href="${href}"${path.startsWith(href) ? ' aria-current="page"' : ''}>${label}</a>`).join('')}</nav>
  </div>
</header>
<p class="disclosure" role="note"><span class="wrap"><b>Disclosure:</b> We earn a commission when you buy through some of our store links. It never changes the order of prices.</span></p>
<main id="main">
${body}
</main>
<footer class="site-footer">
  <div class="wrap footer-inner">
    <p><strong>${SITE.name}</strong> ${esc(SITE.tagline)}</p>
    <p class="fine">We may earn a commission when you buy through links on this site, at no cost to you. It never changes the order of prices. <a href="/disclosure/">Affiliate disclosure</a></p>
    <nav class="footer-nav" aria-label="Footer">${FOOTER.map(([title, links]) => `<div><p>${title}</p><ul>${links.map(([href, label]) => `<li><a href="${href}">${label}</a></li>`).join('')}</ul></div>`).join('')}</nav>
  </div>
</footer>
<script src="/app.js" defer></script>
</body>
</html>`;
}

export function breadcrumbs(items) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE.url + path })),
  };
}

export function timeAgo(iso) {
  const d = new Date(iso);
  return `<time datetime="${iso}" data-ago>${d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })}</time>`;
}

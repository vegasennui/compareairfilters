import { SITE } from '../site.js';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const money = (n) => `$${Number(n).toFixed(2)}`;
export const sizeLabel = (size) => size.replace(/x/g, ' × ');

const NAV = [
  ['/sizes/', 'All sizes'],
  ['/guides/merv-ratings/', 'MERV guide'],
  ['/guides/find-your-filter-size/', 'Find your size'],
  ['/how-we-compare/', 'How we compare'],
];

const LOGO = `<svg width="28" height="28" viewBox="0 0 32 32" aria-hidden="true"><rect x="2" y="2" width="28" height="28" rx="7" fill="var(--accent)"/><path d="M8 11c3-2 5 2 8 0s5-2 8 0M8 16c3-2 5 2 8 0s5-2 8 0M8 21c3-2 5 2 8 0s5-2 8 0" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/></svg>`;

export function page({ path, title, description, body, sample = false, noindex = false, schema = null }) {
  const canonical = SITE.url + path;
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${canonical}">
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
<main id="main">
${body}
</main>
<footer class="site-footer">
  <div class="wrap footer-inner">
    <p><strong>${SITE.name}</strong> ${esc(SITE.tagline)}</p>
    <p class="fine">We may earn a commission when you buy through links on this site, at no cost to you. It never changes the order of prices. <a href="/disclosure/">Affiliate disclosure</a></p>
    <nav aria-label="Footer"><a href="/about/">About</a><a href="/cheapest-air-filter-store/">Cheapest store</a><a href="/guides/merv-8-vs-11-vs-13/">MERV 8 vs 11 vs 13</a><a href="/guides/fiberglass-vs-pleated/">Fiberglass vs pleated</a><a href="/guides/1-inch-vs-4-inch-air-filter/">1 vs 2 vs 4 inch</a><a href="/how-we-compare/">How we compare</a><a href="/disclosure/">Disclosure</a><a href="/privacy/">Privacy</a><a href="/guides/how-often-to-change/">How often to change</a></nav>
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

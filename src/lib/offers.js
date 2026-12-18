import { normaliseSize } from './sizes.js';

// An offer is one buyable listing: a pack of filters at a price from a store.
// Importers turn feeds into raw offers; normaliseOffer fills in what it can
// read from the title and checks that the offer is safe to publish.

export const MAX_AGE_HOURS = 72;

export function parseRating(title) {
  const t = String(title);
  let m = t.match(/\bMERV[\s-]*(\d{1,2})\b/i);
  if (m) return { system: 'MERV', value: Number(m[1]) };
  m = t.match(/\bMPR[\s-]*(\d{3,4})\b/i);
  if (m) return { system: 'MPR', value: Number(m[1]) };
  m = t.match(/\bFPR[\s-]*(\d{1,2})\b/i);
  if (m) return { system: 'FPR', value: Number(m[1]) };
  return null;
}

export function parsePackCount(title) {
  const t = String(title);
  const patterns = [
    /\bpack\s+of\s+(\d{1,3})\b/i,
    // The lookbehind stops "16x25x1 Filters" reading as a 1-pack.
    /(?<![x×X\d.])\b(\d{1,3})[\s-]*(?:pack|pk|count|ct|filters)\b/i,
    /\bcase\s+of\s+(\d{1,3})\b/i,
  ];
  for (const p of patterns) {
    const m = t.match(p);
    if (m) return Number(m[1]);
  }
  return null;
}

function num(v) {
  if (v === undefined || v === null || v === '') return null;
  const n = Number(String(v).replace(/[$,\s]/g, ''));
  return Number.isFinite(n) ? n : null;
}

function bool(v, fallback = true) {
  if (v === undefined || v === null || v === '') return fallback;
  return !/^(false|no|0|out ?of ?stock|oos|discontinued)$/i.test(String(v).trim());
}

// Returns { offer, problems }. An offer with problems is held back.
export function normaliseOffer(raw, now = new Date()) {
  const problems = [];
  const title = String(raw.title ?? '').trim();
  const size = raw.size ? normaliseSize(raw.size) : normaliseSize(title);
  const rating = raw.ratingSystem && raw.ratingValue
    ? { system: String(raw.ratingSystem).toUpperCase(), value: Number(raw.ratingValue) }
    : raw.merv ? { system: 'MERV', value: Number(raw.merv) } : parseRating(title);
  const packCount = num(raw.packCount) ?? parsePackCount(title);
  const price = num(raw.price);
  const shipping = num(raw.shipping);
  const checkedAt = raw.checkedAt ? new Date(raw.checkedAt) : null;

  if (!title) problems.push('missing title');
  if (!raw.retailer) problems.push('missing retailer');
  if (!raw.url) problems.push('missing url');
  if (!size) problems.push('could not read size');
  if (!packCount || packCount < 1) problems.push('could not read pack count');
  if (price === null || price <= 0) problems.push('missing price');
  if (!checkedAt || Number.isNaN(checkedAt.getTime())) problems.push('missing check time');
  else if ((now - checkedAt) / 36e5 > MAX_AGE_HOURS) problems.push(`price older than ${MAX_AGE_HOURS}h`);

  const inStock = bool(raw.inStock);
  if (!inStock) problems.push('out of stock');

  const total = price !== null ? price + (shipping ?? 0) : null;
  const offer = {
    id: raw.id || `${raw.retailer}|${raw.url}`,
    retailer: String(raw.retailer ?? ''),
    brand: String(raw.brand ?? ''),
    title,
    url: raw.affiliateUrl || raw.url,
    affiliate: Boolean(raw.affiliateUrl),
    size,
    rating,
    packCount,
    price,
    shipping,                    // null = unknown, 0 = free
    total,
    perFilter: total && packCount ? Math.round((total / packCount) * 100) / 100 : null,
    inStock,
    checkedAt: checkedAt && !Number.isNaN(checkedAt.getTime()) ? checkedAt.toISOString() : null,
    source: raw.source ?? 'manual',
    sample: Boolean(raw.sample),
  };

  // Sanity bounds: anything outside them is almost always a parsing error.
  if (offer.perFilter !== null && (offer.perFilter < 1 || offer.perFilter > 150)) {
    problems.push(`per-filter price $${offer.perFilter} looks wrong`);
  }
  if (packCount && packCount > 48) problems.push(`pack count ${packCount} looks wrong`);

  return { offer, problems };
}

// Hold back any offer whose per-filter price moved more than `limit`
// since it was last published, so a feed error cannot reach the site.
export function priceJumpProblem(offer, previous, limit = 0.5) {
  const before = previous?.[offer.id]?.perFilter;
  if (!before || !offer.perFilter) return null;
  const change = Math.abs(offer.perFilter - before) / before;
  return change > limit
    ? `per-filter price moved ${Math.round(change * 100)}% ($${before} to $${offer.perFilter}); needs review`
    : null;
}

export function ratingLabel(r) {
  return r ? `${r.system} ${r.value}` : 'Rating not listed';
}

// Groups used on size pages. MPR and FPR are brand scales with no exact
// MERV conversion, so they are shown separately rather than guessed.
export function ratingGroup(r) {
  if (!r) return 'other';
  if (r.system !== 'MERV') return 'other';
  if (r.value <= 7) return 'merv-1-7';
  if (r.value <= 10) return 'merv-8-10';
  if (r.value <= 12) return 'merv-11-12';
  return 'merv-13-plus';
}

export const RATING_GROUPS = [
  { id: 'merv-8-10', label: 'MERV 8–10', note: 'Basic dust and pollen' },
  { id: 'merv-11-12', label: 'MERV 11–12', note: 'Better for pets and allergies' },
  { id: 'merv-13-plus', label: 'MERV 13+', note: 'Finest particles, more airflow resistance' },
  { id: 'merv-1-7', label: 'MERV 1–7', note: 'Fiberglass and very basic' },
  { id: 'other', label: 'MPR / FPR / other', note: 'Brand rating scales' },
];

// Cheapest first by delivered price per filter. Unknown shipping sorts
// after known delivered prices at the same price.
export function rankOffers(offers) {
  return [...offers].sort((a, b) =>
    a.perFilter - b.perFilter || (a.shipping === null) - (b.shipping === null) || a.retailer.localeCompare(b.retailer));
}

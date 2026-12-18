import { ratingGroup, rankOffers } from './offers.js';

// Daily record of the lowest per-filter price for each size and rating group:
//   { "16x25x1": { "2026-12-18": { "merv-8-10": 5.32, ... } } }
// The daily build adds today's prices, so trends build up over time.

export const KEEP_DAYS = 400;

export function lowestByGroup(offers) {
  const out = {};
  for (const o of rankOffers(offers)) {
    const g = ratingGroup(o.rating);
    if (!(g in out)) out[g] = o.perFilter;
  }
  return out;
}

export function recordDay(history, published, date) {
  const bySize = new Map();
  for (const o of published) {
    if (!bySize.has(o.size)) bySize.set(o.size, []);
    bySize.get(o.size).push(o);
  }
  const next = structuredClone(history);
  for (const [size, offers] of bySize) {
    next[size] ??= {};
    next[size][date] = lowestByGroup(offers);
  }
  // Drop days older than KEEP_DAYS.
  const cutoff = new Date(Date.parse(date) - KEEP_DAYS * 864e5).toISOString().slice(0, 10);
  for (const days of Object.values(next)) for (const d of Object.keys(days)) if (d < cutoff) delete days[d];
  return next;
}

// Points for one size and group, oldest first: [{ date, price }].
export function series(history, size, group, days = 90, today = new Date().toISOString().slice(0, 10)) {
  const from = new Date(Date.parse(today) - days * 864e5).toISOString().slice(0, 10);
  return Object.entries(history?.[size] ?? {})
    .filter(([d, g]) => d >= from && d <= today && g[group] != null)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, g]) => ({ date, price: g[group] }));
}

// A small inline SVG line chart. Decorative: the numbers are also in text.
export function sparkline(points, { width = 240, height = 48 } = {}) {
  if (points.length < 2) return '';
  const prices = points.map((p) => p.price);
  const lo = Math.min(...prices), hi = Math.max(...prices);
  const span = hi - lo || 1;
  const step = width / (points.length - 1);
  const xy = points.map((p, i) => [i * step, height - 4 - ((p.price - lo) / span) * (height - 8)]);
  const d = xy.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
  const [lx, ly] = xy[xy.length - 1];
  return `<svg class="spark" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" aria-hidden="true" focusable="false"><path d="${d}" fill="none" stroke="var(--accent)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${lx.toFixed(1)}" cy="${ly.toFixed(1)}" r="3" fill="var(--accent)"/></svg>`;
}

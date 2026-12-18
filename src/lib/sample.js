// Made-up offers for previewing the design before real feeds exist.
// Store and brand names are obviously fictional, every page shows a
// "sample prices" banner, and `npm run build` never includes them.
import { SIZES, parseSize } from './sizes.js';

const STORES = ['Sample Store A', 'Sample Store B', 'Sample Store C', 'Sample Store D'];
const RATINGS = [8, 11, 13];
const PACKS = [1, 4, 6, 12];

// Deterministic pseudo-random numbers so previews are stable.
function rng(seed) {
  let s = seed;
  return () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296);
}

export function sampleOffers(now = new Date()) {
  const offers = [];
  SIZES.forEach((size, si) => {
    const { w, h, d } = parseSize(size);
    const area = (w * h) / 400;
    const base = (d === 1 ? 6 : d === 2 ? 12 : 24) * (0.8 + area * 0.4);
    const r = rng(si + 7);
    STORES.forEach((store, i) => {
      for (const merv of RATINGS.slice(0, 1 + ((i + 1) % 3))) {
        const pack = PACKS[Math.floor(r() * PACKS.length)];
        const each = base * (1 + (merv - 8) * 0.09) * (0.85 + r() * 0.35) * (pack >= 6 ? 0.82 : 1);
        offers.push({
          id: `sample-${size}-${i}-${merv}-${pack}`,
          retailer: store,
          brand: 'Example Brand',
          title: `${size} MERV ${merv} Pleated Air Filter, ${pack}-Pack`,
          url: 'https://example.com/',
          price: (Math.round(each * pack * 100) / 100 - 0.01).toFixed(2),
          shipping: i === 3 ? '' : pack * each > 35 ? '0' : '5.99',
          checkedAt: new Date(now - r() * 20 * 36e5).toISOString(),
          inStock: 'true',
          source: 'sample',
          sample: true,
        });
      }
    });
  });
  return offers;
}

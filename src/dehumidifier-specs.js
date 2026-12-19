// Crawl space dehumidifiers: what the makers and the federal tests say.
//
// pints     capacity in pints a day at 80°F and 60% humidity, the rating most makers use
// max       AlorAir's headline "PPD", measured at 90°F and 90% humidity
// cool      capacity in pints a day and liters removed per kWh in the cooler, federal-style
//           test: { pints, eff, at: 65 | 73 (°F), by }. Portable units are tested at 65°F,
//           whole-home units at 73°F, so the two can't be compared with each other.
// sqft      the area the maker says it covers (the best-sealed case where it gives several)
// handle    the product's page on the store's site
//
// Checked Dec 19, 2026 against: aloraircrawlspace.com product pages, santa-fe-products.com
// product pages, shop.aprilaire.com product pages, and Energy Star's public dataset
// (data.energystar.gov, mgiu-hu4z). Leave a value out when the maker doesn't publish it.
const ES = 'Energy Star';

export const ALORAIR = [
  { id: 'HD35PS', name: 'Sentinel HD35PS', handle: 'alorair-sentinel-hd35ps-crawl-space-dehumidifier', pints: 35, max: 70, sqft: 1000, pump: true, lift: 19.6, cfm: 127, lb: 36.3, dims: '15.2 × 11.2 × 11.4', low: 33, cool: { pints: 23, eff: 1.83, at: 65, by: ES } },
  { id: 'HD35P', name: 'Sentinel HD35P', handle: 'alorair-70-ppd-crawl-space-dehumidifier-sentinel-hd35p', pints: 35, max: 70, sqft: 1000, pump: true, lift: 19.6, cfm: 115, lb: 38.2, dims: '15.2 × 11.2 × 11.4', low: 33 },
  { id: 'D35', name: 'Helios D35', handle: 'alorair-70-ppd-crawl-space-dehumidifier-with-drain-hose-helios-d35-size-for-1000-sq-ft', pints: 35, max: 70, sqft: 1000, pump: false, cfm: 97, lb: 25.1, dims: '16.4 × 11.3 × 10.8', low: 37, cool: { pints: 24, eff: 1.95, at: 65, by: ES } },
  { id: 'HD55', name: 'Sentinel HD55 (blue)', handle: 'alorair-113-ppd-crawl-space-dehumidifiers-sentinel-hd55-blue', pints: 53, max: 113, sqft: 1200, pump: false, cfm: 120, lb: 41.7, dims: '19.2 × 12.2 × 13.3', low: 34 },
  { id: 'HD55S', name: 'Sentinel HD55S (white)', handle: 'alorair-120-ppd-crawl-space-dehumidifiers-sentinel-hd55-white', pints: 55, max: 120, sqft: 1300, pump: false, cfm: 130, lb: 41.7, dims: '19.2 × 12.2 × 13.3', low: 34, cool: { pints: 36.3, eff: 2.08, at: 65, by: ES } },
  { id: 'HDi55', name: 'Sentinel HDi55 (blue)', handle: 'alorair-sentinel-hdi55-blue-crawl-space-dehumidifier', pints: 55, max: 120, sqft: 1300, pump: true, cfm: 130, lb: 41.7, dims: '19.2 × 12.2 × 13.3', low: 34 },
  { id: 'HD55P', name: 'Sentinel HD55P', handle: 'alorair-120-pint-crawl-space-dehumidifier-sentinel-hd55p', pints: 55, max: 120, sqft: 1300, pump: true, lift: 19.6, cfm: 153 },
  { id: 'HDi65S', name: 'Sentinel HDi65S (black)', handle: 'alorair-120-ppd-crawl-space-dehumidifiers-sentinel-hdi65-black', pints: 55, max: 120, sqft: 1300, pump: true, cfm: 130, lb: 57.3, dims: '19.2 × 12.2 × 13.3', low: 34 },
  { id: 'G60', name: 'Galaxy 60', handle: 'alorair-145-pint-crawlspace-dehumidifiers-with-drain-hose-galaxy-60', pints: 60, max: 145, sqft: 1800, pump: false, cfm: 165, lb: 47.5, dims: '21.3 × 11.7 × 14.2', low: 37 },
  { id: 'G60P', name: 'Galaxy 60P', handle: 'alorair-145-ppd-crawl-spaces-dehumidifier-with-pump-and-drain-hose-galaxy-60p-size-for-1800-sq-ft', pints: 60, max: 145, sqft: 1800, pump: true, cfm: 165, lb: 47.5, dims: '21.3 × 11.7 × 14.2', low: 37 },
  { id: 'G85P', name: 'Galaxy 85P', handle: 'crawlspace-dehumidifiers-with-pump-and-drain-hose-galaxy-85p', pints: 85, max: 180, sqft: 2300, pump: true, cfm: 194, lb: 57.3, dims: '21.3 × 11.7 × 14.2', low: 37 },
  { id: 'HD90', name: 'Sentinel HD90 (white)', handle: 'alorair-198-ppd-crawl-space-dehumidifiers-sentinel-hd90-white', pints: 90, max: 198, sqft: 2600, pump: false, cfm: 210, lb: 67.2, dims: '23.2 × 15.2 × 17.7', low: 34 },
  { id: 'HDi90', name: 'Sentinel HDi90 (ductable)', handle: 'alorair-198-ppd-crawl-space-dehumidifiers-sentinel-hdi90-duct-able', pints: 90, max: 198, sqft: 2600, pump: true, cfm: 210, lb: 70.5, dims: '23.2 × 15.2 × 17.7', low: 34 },
  // Its page says both 100 and 120 pints at 80°F; the model number and retailers say 100.
  { id: 'HDi100', name: 'Sentinel HDi100', handle: 'alorair-220ppd-crawl-space-dehumidifier-sentinel-hdi100-white', pints: 100, max: 220, sqft: 2900, pump: true, lb: 88, dims: '23.8 × 14.7 × 17.9', low: 34 },
  { id: 'HDi120', name: 'Sentinel HDi120', handle: 'alorair-235-ppd-crawl-space-dehumidifier-sentinel-hdi120-white', pints: 120, max: 235, sqft: 3300, pump: true, lift: 14.7, lb: 88, dims: '23.8 × 14.7 × 17.9', low: 34 },
].map((m) => ({ brand: 'AlorAir', store: 'AlorAir', url: `https://aloraircrawlspace.com/products/${m.handle}`, ...m }));

// Santa Fe and AprilAire don't publish prices, so these are Sylvane's, looked up by hand.
// To refresh: open each page, update `ref`, then change REF_CHECKED. They disappear from
// the site REF_MAX_DAYS after that date.
export const REF_CHECKED = '2026-12-19';
export const REF_MAX_DAYS = 95;
const sylvane = (handle) => `https://www.sylvane.com/products/${handle}`;

export const OTHERS = [
  { id: 'E050', brand: 'AprilAire', name: 'E050', pints: 50, sqft: 1600, pump: false, lb: 46, dims: '25 × 10 × 10', ref: 1284.95, url: sylvane('aprilaire-e050-dehumidifier') },
  { id: 'E070', brand: 'AprilAire', name: 'E070', pints: 70, sqft: 2200, pump: false, cfm: 200, dims: '25 × 12.5 × 12.5', ref: 1395, url: sylvane('aprilaire-e070-70-pint-dehumidifier') },
  { id: 'E080', brand: 'AprilAire', name: 'E080', pints: 80, sqft: 4400, pump: false, cfm: 185, dims: '26 × 15 × 14', ref: 1490, cool: { pints: 65, eff: 2.35, at: 73, by: ES }, url: sylvane('aprilaire-e080-80-pint-energy-star-dehumidifier') },
  { id: 'E100', brand: 'AprilAire', name: 'E100', pints: 100, sqft: 5500, pump: false, dims: '26 × 15 × 14', ref: 1873, cool: { pints: 85, eff: 2.35, at: 73, by: ES }, url: sylvane('aprilaire-e100-100-pint-energy-star-whole-house-dehumidifier') },
  { id: 'C70', brand: 'Santa Fe', name: 'Compact70', pints: 70, sqft: 2600, sealed: [2600, 2200, 1800], pump: false, cfm: 150, lb: 55, dims: '21 × 12 × 12', low: 49, ref: 1365, cool: { pints: 43.7, eff: 1.96, at: 65, by: 'Santa Fe' }, url: sylvane('santa-fe-compact70-dehumidifier') },
  { id: 'O105', brand: 'Santa Fe', name: 'Oasis105', pints: 102, sqft: 3300, sealed: [3300, 2900, 2500], pump: false, cfm: 280, lb: 59, dims: '24 × 14.5 × 16', low: 49, ref: 1959, cool: { pints: 67, eff: 2.82, at: 65, by: 'Santa Fe' }, url: sylvane('santa-fe-oasis105-dehumidifier') },
  { id: 'AD110', brand: 'Santa Fe', name: 'Advance Dry110', pints: 110, sqft: 3600, pump: false, cfm: 370, lb: 102, dims: '29 × 24 × 14.4', low: 40, ref: 2085, cool: { pints: 70, eff: 2.8, at: 65, by: 'Santa Fe' }, url: sylvane('santa-fe-advance-dry110-dehumidifier') },
].map((m) => ({ store: 'Sylvane', ...m }));

// US average home electricity price, 12 months to September 2026, in dollars per kWh.
// Source: EIA Electric Power Monthly, table 5.3.
export const KWH_PRICE = 0.1805;
export const LITERS_PER_PINT = 0.473176;

export const SOURCES = {
  energyStar: ['Energy Star certified dehumidifiers', 'https://data.energystar.gov/d/mgiu-hu4z'],
  doe: ['US Department of Energy dehumidifier test (10 CFR 430, appendix X1)', 'https://www.ecfr.gov/current/title-10/chapter-II/subchapter-D/part-430/subpart-B/appendix-Appendix%20X1%20to%20Subpart%20B%20of%20Part%20430'],
  eia: ['EIA average electricity prices', 'https://www.eia.gov/electricity/monthly/epm_table_grapher.php?t=epmt_5_3'],
  epa: ['EPA mold course, chapter 9', 'https://www.epa.gov/mold/mold-course-chapter-9'],
  alorairWarranty: ['AlorAir warranty', 'https://www.alorair.com/page/product-warranty'],
  santaFeWarranty: ['Santa Fe warranty', 'https://www.santa-fe-products.com/warranty-registration/'],
  santaFeC70: ['Santa Fe Compact70 specifications', 'https://www.santa-fe-products.com/product/compact-70-dehumidifier/'],
  aprilaire: ['AprilAire E050 product page', 'https://shop.aprilaire.com/collections/dehumidifier/products/aprilaire-e050-50-pint-compact-tight-space-dehumidifier'],
};

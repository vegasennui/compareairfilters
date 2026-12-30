// Affiliate deep links, by retailer name as it appears on the site.
//
// Once a program approves you, paste its deep-link template here with {url}
// where the store's own page address goes. Every price from that store then
// links through your tracking link; no other change is needed.
//
// Impact (Filterbuy, Walmart, Home Depot): in Impact, open the brand, then
// Create a Link / Deep Link, and copy a link for the store's home page. It looks
// like https://store.sjv.io/c/1234567/890123/45678 . Add ?u={url} to the end:
//   'Filterbuy': 'https://filterbuy.sjv.io/c/1234567/890123/45678?u={url}',
//
// Awin: publisher id 3192389. Applied Dec 17, 2026; uncomment a line only
// once that store approves you. Nordic Pure (88957) approved Dec 18, 2026.
// Still pending (advertiser ids: Filter King 125512, Aerostar 60685, Filters Delivered 89147,
// DiscountFilterStore 126373). FiltersFast (73760) approved Dec 30, 2026: its prices and
// tracking links come from its Awin feed (src/collectors/awin.js), never from its pages.
//   'STORE': 'https://www.awin1.com/cread.php?awinmid=ADVERTISER&awinaffid=3192389&ued={url}',
//
// Dehumidifiers: the AlorAir crawl space store is Awin advertiser 104549 (not 124284 or
// 126513, which are other AlorAir listings). Approved Dec 20, 2026.
// Sylvane's program is on CJ Affiliate.
//
// Rakuten Advertising: account active since Dec 18, 2026. Once a store approves
// you, create a deep link in the dashboard and copy its id= value (a short code,
// not the numeric site id). Factory Direct Filters is advertiser 40213:
//   'STORE': 'https://click.linksynergy.com/deeplink?id=CODE&mid=ADVERTISER&murl={url}',
// Discount Filters had no program there on Dec 18, 2026.
//
// Leave a store out to link to it directly.
export const AFFILIATE_LINKS = {
  'Nordic Pure': 'https://www.awin1.com/cread.php?awinmid=88957&awinaffid=3192389&ued={url}',
  'AlorAir': 'https://www.awin1.com/cread.php?awinmid=104549&awinaffid=3192389&ued={url}',
  'FiltersFast': 'https://www.awin1.com/cread.php?awinmid=73760&awinaffid=3192389&ued={url}',
};

export function storeLink(offer) {
  if (offer.affiliate) return offer.url; // the feed supplied a tracking link
  const template = AFFILIATE_LINKS[offer.retailer];
  return template ? template.replace('{url}', encodeURIComponent(offer.url)) : offer.url;
}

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
// once that store approves you (advertiser ids: Nordic Pure 88957,
// Filter King 125512, Aerostar 60685, Filters Delivered 89147,
// DiscountFilterStore 126373, FiltersFast 73760):
//   'Nordic Pure': 'https://www.awin1.com/cread.php?awinmid=88957&awinaffid=3192389&ued={url}',
//
// Rakuten Advertising (Discount Filters): use your site id and the advertiser id:
//   'Discount Filters': 'https://click.linksynergy.com/deeplink?id=SITEID&mid=ADVERTISER&murl={url}',
//
// Leave a store out to link to it directly.
export const AFFILIATE_LINKS = {
};

export function storeLink(offer) {
  if (offer.affiliate) return offer.url; // the feed supplied a tracking link
  const template = AFFILIATE_LINKS[offer.retailer];
  return template ? template.replace('{url}', encodeURIComponent(offer.url)) : offer.url;
}

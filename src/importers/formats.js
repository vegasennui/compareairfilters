// Column mappings from feed exports to raw offer fields.
// Each field lists the header names to try, in order. Header matching
// ignores case, spaces, underscores and hyphens.
//
// IMPORTANT: the network mappings are best guesses. Before relying on one,
// download a real export from the network and confirm the headers match;
// `npm run import` prints any header it could not map.

export const FORMATS = {
  // Hand-entered prices, or any feed you have converted to this layout.
  manual: {
    retailer: ['retailer'],
    brand: ['brand'],
    title: ['title'],
    url: ['url'],
    affiliateUrl: ['affiliate_url'],
    price: ['price'],
    shipping: ['shipping'],
    packCount: ['pack_count'],
    size: ['size'],
    merv: ['merv'],
    inStock: ['in_stock'],
    checkedAt: ['checked_at'],
    id: ['id'],
  },
  // Impact product catalog export (Filterbuy, Walmart, Home Depot and others).
  impact: {
    retailer: ['Campaign Name', 'Manufacturer'],
    brand: ['Manufacturer', 'Brand'],
    title: ['Name', 'Product Name'],
    url: ['Product URL', 'Url'],
    affiliateUrl: ['Tracking Link', 'Deep Link'],
    price: ['Current Price', 'Sale Price', 'Price'],
    shipping: ['Shipping Rate', 'Shipping'],
    inStock: ['Stock Availability', 'Availability'],
    id: ['Catalog Item Id', 'Unique Merchant SKU', 'Id'],
  },
  // CJ Affiliate product feed.
  cj: {
    retailer: ['PROGRAM_NAME', 'ADVERTISER_NAME'],
    brand: ['BRAND', 'MANUFACTURER'],
    title: ['TITLE', 'NAME'],
    url: ['LINK'],
    affiliateUrl: ['BUYURL', 'LINK'],
    price: ['SALE_PRICE', 'PRICE'],
    shipping: ['SHIPPING(COUNTRY:REGION:SERVICE:PRICE)', 'SHIPPING'],
    inStock: ['AVAILABILITY', 'INSTOCK'],
    id: ['ID', 'SKU'],
  },
  // Awin product feed.
  awin: {
    retailer: ['merchant_name'],
    brand: ['brand_name'],
    title: ['product_name'],
    url: ['merchant_deep_link'],
    affiliateUrl: ['aw_deep_link'],
    price: ['search_price', 'store_price'],
    shipping: ['delivery_cost'],
    inStock: ['in_stock', 'stock_status'],
    id: ['aw_product_id', 'merchant_product_id'],
  },
};

const key = (h) => h.toLowerCase().replace(/[\s_-]/g, '');

export function mapRow(row, format) {
  const byKey = new Map(Object.keys(row).map((h) => [key(h), h]));
  const out = {};
  for (const [field, names] of Object.entries(FORMATS[format])) {
    for (const n of names) {
      const h = byKey.get(key(n));
      if (h !== undefined && row[h] !== '') { out[field] = row[h]; break; }
    }
  }
  return out;
}

export function unmappedFields(headers, format) {
  const have = new Set(headers.map(key));
  return Object.entries(FORMATS[format])
    .filter(([, names]) => !names.some((n) => have.has(key(n))))
    .map(([field]) => field);
}

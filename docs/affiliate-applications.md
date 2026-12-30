# Affiliate applications

Ready-to-paste answers for the affiliate network forms. The owner creates each
account and fills in the personal, tax and payout sections; everything about the
site is below.

## Status (December 19, 2026)

- **Impact:** applied; the marketplace application was declined automatically
  within seconds (new site, little traffic). The site is verified there (the
  `impact-site-verification` tag on the homepage). Reapply or appeal to Impact
  support once the site has traffic. Filterbuy's affiliate pages
  (/earn-with-filterbuy, /partner) were gone on this date, so its program may
  have closed.
- **Awin:** approved, publisher ID 3192389. Profile complete (logo from
  `design/logo-400.png`). Applied to six filter stores. Nordic Pure approved
  December 18, 2026 and its links are live. AlorAir (for the dehumidifier pages)
  approved December 20, 2026 and its links are live. FiltersFast approved
  December 30, 2026; its prices come from its Awin feed (see the README). The
  other four filter stores were still pending then, and none had been rejected:

  | Store | Awin ID | Commission | Cookie | Product feed | Payment record |
  |---|---|---|---|---|---|
  | Nordic Pure | 88957 | 5% | 120 days | No | Good |
  | Filter King | 125512 | 7.5% | 30 days | Yes (12,637 products) | Pays only after the store pays Awin |
  | Aerostar Air Filters | 60685 | from 5% | 30 days | No | Pays only after the store pays Awin |
  | Filters Delivered | 89147 | not listed | 90 days | No | Good |
  | DiscountFilterStore.com | 126373 | not listed | 30 days | Yes (2,773 products) | Pays only after the store pays Awin; averages 87 days |
  | FiltersFast.com | 73760 | up to 8% for content sites; no unauthorized coupons | 30 days | Yes (20,454 products) | Accelerated payments; averages 70 days |
  | AlorAir crawl space store | 104549 | 13% | 90 days | Yes (373 products) | Good; averages 21 days |

  Filter King, Aerostar, DiscountFilterStore and FiltersFast aren't on the
  site yet (their sites blocked price collection or weren't tried). Their
  Awin product feeds would add their prices once approved. Custom Filters
  Direct's Awin page (107097) was gone on December 17, 2026.
- **Rakuten Advertising**: account active since December 18, 2026. Discount
  Filters isn't there, despite what affiliate directories say. Filterbuy
  shows up in search, but its program pages are gone. Factory Direct Filters
  (40213): applied December 18, 2026, pending. It has deep links and a product
  catalog; Rakuten Support must switch on product feeds for the account first.
  Its terms keep commission rates confidential, so don't write them here.

## Where each store's program is

| Store | Network | Notes |
|---|---|---|
| Filterbuy | Impact | Best fit. Advertises up to 25% on new-customer sales ([filterbuy.com/earn-with-filterbuy](https://filterbuy.com/earn-with-filterbuy)). |
| Home Depot | Impact | Same Impact account. Big retailers often turn down brand-new sites; reapply once there is traffic. |
| Walmart | Impact | Same as Home Depot. |
| Nordic Pure | Awin | Their [affiliate page](https://www.nordicpure.com/welcome-to-our-affiliate-network/) says to join Awin and search for "Nordic Pure". No brand-keyword ads allowed. |
| Discount Filters | None found | Not on Rakuten or FlexOffers on December 18, 2026. Sovrn Commerce has a page for it; rates show only after sign-up. |

Order: Impact first (one account covers three stores), then Awin, then Rakuten.
Amazon Associates can wait: new accounts must make 3 sales in 180 days.

## Have ready (goes only into the network's own forms)

- Legal name, mailing address and phone number.
- Tax form (W-9): SSN, or an EIN, which is free from the IRS and keeps your SSN off these forms.
- Payout: bank account or PayPal.

## Answers

**Website:** https://compareairfilters.com

**Site / property name:** CompareAirFilters

**Contact email:** hello@compareairfilters.com (an alias on the owner's mailbox)

**Category:** Home & Garden → Home Improvement (HVAC / air filters)

**Partner type / promotional method:** Content site → comparison shopping / price comparison

**Traffic sources:** Organic search only. No paid search, no bidding on brand
keywords, no coupon or cashback, no email, no incentivized traffic.

**Monthly visitors:** New site, launched December 2026. Choose the lowest bracket
(for example 0–1,000). Don't overstate it; networks check.

**Short description (under 250 characters):**

> Price comparison for furnace and AC air filters. Every common filter size has a
> page ranking packs from the major filter stores by delivered price per filter,
> with prices checked daily.

**Long description:**

> CompareAirFilters.com helps homeowners find the cheapest replacement air filter
> for their exact size. Each of 70 common sizes (1, 2 and 4 inch) has its own page
> that ranks every pack from Filterbuy, Discount Filters, Nordic Pure, Home Depot
> and Walmart by price per filter, shipping included, grouped by MERV rating.
> Prices are refreshed daily, and out-of-date or out-of-stock prices are hidden.
> Guides cover which store is cheapest, MERV 8 vs 11 vs 13, fiberglass vs pleated,
> how often to change a filter, and 1-inch vs 4-inch cost per month. Affiliate
> links are disclosed on every page and at /disclosure/.

**How will you promote us?**

> Your products appear on the size pages for every size you sell, ranked by price
> per filter with shipping included, and link straight to the product page. When
> you are the cheapest for a size, you are shown first. Once approved, we would
> use your product feed through the network so prices and links stay accurate.

**Pages to show a reviewer:**

- https://compareairfilters.com/sizes/16x25x1/ (a typical size page)
- https://compareairfilters.com/cheapest-air-filter-store/
- https://compareairfilters.com/guides/merv-8-vs-11-vs-13/
- https://compareairfilters.com/disclosure/
- https://compareairfilters.com/privacy/
- https://compareairfilters.com/about/

## After a store approves you

Send the tracking link (it isn't secret; it appears in every click), or paste
its deep-link template into `src/affiliates.js` with `{url}` where the product
address goes. The formats are in that file. Every price from that store then
links through your tracking link on the next deploy.

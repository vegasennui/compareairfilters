# CompareAirFilters

A static site that ranks home air filter packs by **price per filter**, size by size.
No dependencies: just Node 20 or newer.

## Commands

| Command | What it does |
|---|---|
| `npm run preview` | Build with made-up sample prices and serve at http://localhost:4321 |
| `npm run build` | Build the real site into `dist/` (real prices only) |
| `npm run import -- <file.csv> --format <fmt> --source <name>` | Add a price feed |
| `npm test` | Run the tests |

Formats: `manual`, `impact`, `cj`, `awin`. The network column mappings in
`src/importers/formats.js` are best guesses: check them against your first real export.

## Adding prices

1. **By hand:** copy `data/imports/manual-template.csv`, fill in rows, then
   `npm run import -- my-prices.csv --format manual --source manual`.
   Set `checked_at` to when you saw the price (for example `2026-12-16T15:00:00Z`).
2. **From a network:** download the product catalog export once a program approves
   you, then for example
   `npm run import -- filterbuy.csv --format impact --source filterbuy --retailer Filterbuy`.

3. **Store pages, checked daily:** `node src/collectors/filterbuy.js`,
   `node src/collectors/discountfilters.js` and `node src/collectors/nordicpure.js`
   read public size pages or store data (allowed by each site's robots.txt, one
   request every two seconds), then import with
   `npm run import -- data/imports/<store>.csv --source <store>`. The daily workflow
   does this automatically.

Each import replaces `data/offers/<source>.json`.

### Affiliate links

Once a program approves you, paste its deep-link template into
`src/affiliates.js` (instructions are in the file). Every link to that store,
including prices from the collectors, then goes through your tracking link. Feeds
that already contain tracking links can use the `affiliate_url` column instead.

## What gets published

The build only shows an offer when it has a readable size and pack count, a price,
is in stock, and was checked in the last 72 hours. Others are listed in
`reports/held-offers.json` with the reason.

If a price per filter moves more than 50% since the last build, the offer is held for
review. When it's genuine, run `npm run build -- --accept-price-changes`.

Size pages with no prices are marked `noindex` and left out of the sitemap.

## Deploying

The site is hosted on GitHub Pages. `.github/workflows/deploy.yml` runs on every push to
`main`, every morning at 11:17 UTC, and on demand (Actions tab → Run workflow). It runs the
tests, refreshes Filterbuy, Discount Filters and Nordic Pure prices (daily and on-demand runs only;
a code push rebuilds from the saved prices), builds, commits the price data (and
`data/history.json`, the daily lowest price per size) back, and publishes `dist/`.
If a store's fetch fails, its previous prices are kept until they pass 72 hours.

Home Depot and Walmart prices are not refreshed automatically; they drop off the site
72 hours after they were collected, until their affiliate feeds are imported.

**Rebuild at least daily**, after refreshing feeds. Prices older than 72 hours are also
hidden in the browser as a safety net, so a missed rebuild empties pages rather than
showing stale prices.

## Before launch

- `src/site.js`: confirm the contact email works; set `amazonAssociate: true` only once accepted.
- Add real prices for the popular sizes before applying to affiliate programs.

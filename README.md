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

Filterbuy changed the layout of its page data on December 18 or 19, 2026, which stopped
the reader. It now looks fields up by name, and the workflow's `stores-ok` job fails (so
GitHub emails the owner) when Filterbuy or Discount Filters can't be read.

### Sizes

`SIZES` in `src/lib/sizes.js` decides which size pages exist. Only add a size that people
search for and that at least two stores sell; thin pages hurt the whole site in search.
5-inch filters need an entry in `MEDIA` as well: three styles share each nominal size and
don't fit each other, so we price only the Honeywell style (4-3/8 inches deep).

### Pages for searches

`src/cleaner.js` is the DIY box-fan air cleaner cost page (published study figures plus daily
MERV 13 prices). Photos in `public/photos/` are AI illustrations that show no real product.

`src/landing.js` has the pages aimed at particular searches: cheapest MERV 8/11/13, store
against store, cost and calculator, size chart, rating scales and filter direction. The
open data file is `/data/air-filter-prices.csv`. Sitemap dates come from
`data/lastmod.json` and move only when a page's content changes.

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
72 hours after they were collected, until their affiliate feeds are imported. They were
last re-checked by hand from the stores' search pages on December 18, 2026 (UTC), so
they drop off around December 21 unless re-checked again.

Nordic Pure can't be read from GitHub's servers (since December 18, 2026 they get something
other than price data), so the owner's Windows computer does it. A scheduled task named
"CompareAirFilters - Nordic Pure prices" runs `node tools/update-nordicpure.mjs` every
morning in its own copy of this repo (a folder named `CompareAirFilters` in the user's home
folder) and pushes the new prices, which redeploys the site. It runs while the owner is
signed in, and catches up after a missed start. Its log is `reports/nordicpure-update.log`
in that copy. If prices stop arriving for 36 hours, the daily workflow's `stores-ok` job
fails and GitHub emails the owner.

**Rebuild at least daily**, after refreshing feeds. Prices older than 72 hours are also
hidden in the browser as a safety net, so a missed rebuild empties pages rather than
showing stale prices.

## Still to do (needs the owner)

The site is live at https://compareairfilters.com with HTTPS enforced. These steps need
the owner's own accounts, so they are not automated:

- **Email:** done. compareairfilters.com is a secondary domain in the owner's Google
  Workspace, and `hello@compareairfilters.com` (in `src/site.js`) is a free alias on an
  existing mailbox. DNS: MX `smtp.google.com` (priority 1), TXT
  `v=spf1 include:_spf.google.com ~all` and the Google verification TXT. Optional: turn on
  DKIM for the domain (Admin console → Gmail → Authenticate email) before sending from it.
- **Google Search Console:** done December 18, 2026, in the owner's Google account. Domain
  property, verified by the Google TXT record in GoDaddy DNS (keep that record).
  `/sitemap.xml` is submitted; Google read it and found 83 pages. Bing already gets every
  deploy through IndexNow; Bing Webmaster Tools can import the Search Console property.
- **Affiliate programs:** Filterbuy, Home Depot and Walmart (Impact), Nordic Pure (Awin),
  Factory Direct Filters (Rakuten; applied, pending). Answers ready to paste are in
  `docs/affiliate-applications.md`. Then paste each deep-link template into `src/affiliates.js`.
  Set `amazonAssociate: true` in `src/site.js` only once Amazon accepts the site.
- **Google Analytics:** on since December 18, 2026, in the owner's Google account (account
  "CompareAirFilters"). The measurement ID is `gaMeasurementId` in `src/site.js`. The
  tag then goes on every page and the privacy page describes it; empty turns both off. It
  runs only on the live domain, with ad features off, and without cookies in the EEA, UK
  and Switzerland. Clicks on "View at" buttons are sent as `store_click` events with the
  store and filter size.

Stores looked at but not collected: FilterKing (bot challenge) and Aerostar and Custom
Filters Direct (rate-limit our requests). They can be added from affiliate feeds once approved.

### FiltersFast (Awin feed)

FiltersFast approved us on December 30, 2026. Its site turns software away, so its prices come
only from its Awin product feed: `src/collectors/awin.js`, with the secret `AWIN_FEED_KEY`
(Awin → Toolbox → Create-a-Feed; the whole "Feed List Download" link at the top works).

Its affiliate manager answered our questions the same day: orders over $99 ship free (economy,
lower 48 states), the charge on smaller orders shows only at checkout, and prices vary by size, so
we must not show one pack price as if it covered every size. So FiltersFast isn't in the ranked
prices. Instead, five size pages carry a separate table (`src/cabinet.js`) of AprilAire and
Trion Air Bear filters by part number, which our other stores' rows don't cover. Each listing
names its size, and is priced as the smallest order over $99, which makes shipping free.

The daily workflow runs `node src/collectors/awin.js 73760 --cabinet` and saves
`data/cabinet-filters.json`; prices older than 72 hours are hidden. The "Check Awin feed" workflow
prints what was used or left out, and why, and changes nothing. A listing without a pack count is
taken as one filter only if its description doesn't mention a pack. The currency is blank in the
feed; it is a US store.

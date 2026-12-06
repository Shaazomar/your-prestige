# Brand catalogue import plan

Status: **importer built (section 7); backlog import running as hidden drafts.** Last checked: 6 Dec 2026.
Permission: the owner has confirmed Prestige has permission to use product data from the brands below. Keep that confirmation (an email or message from each brand is best) alongside this file.

## 1. Approach

**Scrape once, store in our database, then top up monthly.** Never fetch from a brand's site while a visitor loads a page.

- Products change rarely. Jaquar's sitemap shows only about 24 product pages changed since the September 2026 import.
- Monthly top-up per brand: read the sitemap, add new products, refresh pages whose date changed, mark products that disappeared for review (do not delete automatically).
- Download images into our own S3 storage. Do not link to the brand's images.
- Every import goes through a **review list** first (name, code, category, finish, image), then is applied. The 13 September import left products in wrong categories (for example switches among showers), so category mapping is checked before anything goes live.
- Each run writes an undo file, and never overwrites manual fixes (categories, names, brand-featured products). Records are matched on `sourceProductUrl` and `productCode`.
- Be polite: one request at a time, a few seconds apart, run off-hours, identify with a normal user agent, respect each site's `robots.txt`.
- Run read-only checks first; the live database is shared with the ERP.

## 2. Already in the catalogue

| Brand | Products | Source site | Status |
|---|---|---|---|
| Jaquar | 4,834 | jaquar.com (sitemap: about 6,760 English URLs) | Top-up needed: about 70 products with article numbers are not in the catalogue yet; others (saunas etc.) to be checked by hand |
| Artize | 490 | artize.com/in (sitemap-products: 505) | Top-up needed: about 14 missing |
| Essco | 425 | esscobathware.com (sitemap: about 630) | Check the gap |
| Motto | 333 | mottogroup.in | The site lists about 1,700 tiles across 42 size sections, so about 1,400 are missing. Done through `npm run topup` (see section 7) |
| Velzone | 53 | velzonegranito.com | Check the gap |
| Monolith | 4 |  a source |
 https://www.monolithsurfaces.com/ Check this for monolith | Check the gap

## 3. Brands to add

These brands exist in the admin with 0 products. "Source" is a candidate website to check; **nothing here is confirmed as scrapable until its trial run.**

| Brand | Type | Candidate source | Notes from a quick look |
|---|---|---|---|
| Metro | Bathware / tiles | metrobathandtile.com | Has a sitemap index; product pages not yet seen. First trial brand. |
| Kajaria | Tiles | kajariaceramics.com | Sitemap with about 2,800 URLs |
| Somany | Tiles + bathware | somanyceramics.com | Separate sitemaps for tiles and bathware |
| Nitco | Tiles | nitco.in | No robots.txt; needs a look |
| Lonix | Tiles | lonixceramica.com | In the admin already |
| Soncera, Rock, Silon, Mozart, Monza, Vento, Weber, Boffo, Bathco, Captiva, Angel, Ashvin, Altros, Metrocity, GOLD, DC & Nano | Mixed | Not yet identified | Need an official site found per brand. Some may be local or small brands with only a PDF catalogue. |
| Excel | n/a | n/a | Not a brand per the owner. Remove it from the admin. |

Other major brands worth adding (not in the admin yet): Hindware, Cera, Parryware, Roca, Kohler India, H&R Johnson, Orient Bell, Aquant, Grohe, Duravit. See section 4 for the ones that sell bathtubs and spas.

## 4. Spa, jacuzzi, whirlpool and bathtub sources

Goal: a proper **Bathtubs & Spas** area (bathtubs, whirlpool tubs, jacuzzi, spa and wellness). The catalogue's Wellness category currently holds about 208 products, mostly from Jaquar.

| Source | What it offers | Checked | Notes |
|---|---|---|---|
| Jaquar (already imported) | Whirlpool tubs, spas, saunas, steam | jaquar.com/en/whirlpools, jaquar.com/jaquar-spas, wellness catalogue PDF | Start here: re-sort the existing 208 Wellness products into Bathtubs, Whirlpools, Spas, Saunas |
| Hindware | Bathtubs, whirlpool baths | hindware.com has a sitemap (about 3,700 URLs) and a bathtubs category | Bath collection catalogue PDF is on their site |
| Cera | Acrylic and jacuzzi bathtubs | cera-india.com has a sitemap | Cera jacuzzi tubs also appear on IndiaMART |
| Parryware / Roca | Bathtubs, sanitaryware | parryware.in, roca.in (sitemap about 1,100 URLs) | Parryware master catalogue PDF is public |
| Kohler India | Bathtubs, spa, premium bathware | kohler.co.in has a product sitemap (pdp-sitemap) | Premium range |
| Aquant | Luxury bathware, tubs | aquantindia.com has a sitemap (about 500 URLs) | Dealer in many Indian cities |
| Duravit | Bathtubs, premium sanitaryware | duravit.in blocked a plain request | Ask the brand for an export instead |
| Grohe | Premium fittings, shower spa | grohe.co.in, no sitemap listed | Fittings more than tubs |
| Jacuzzi (global) | Jacuzzi-branded tubs and spas | jacuzzi.com has a product sitemap, but it is a US/Canada site | Only useful if Prestige is a Jacuzzi dealer |
| Villeroy & Boch | Premium tubs | pro.villeroy-boch.com | Price lists exist; India availability unconfirmed |
| Marketplace sellers (IndiaMART, TradeIndia) | Unbranded jacuzzi tubs | listings only | **Do not scrape.** These are third-party sellers, not manufacturers, and the data is unreliable. |

Search results and the quick site checks above are not a substitute for confirming each brand's range, price policy and image terms. Treat "candidate" as "to verify".

## 5. Proposed order

1. **Top up** Jaquar, Artize, Essco, Motto from their sitemaps (adds the missing products).
2. **Re-sort Wellness** into Bathtubs, Whirlpools, Spas, Saunas using existing Jaquar data.
3. **Trial brand: Metro.** Import about 20 products to the review list. If clean, do the rest.
4. **Bathtub and spa brands:** Hindware, Cera, Parryware/Roca, Kohler, Aquant.
5. **Tile brands:** Kajaria, Somany, H&R Johnson, Orient Bell, Nitco.
6. **Long tail:** find an official source per remaining brand, or ask the brand for its product file or catalogue PDF.
7. **Monthly top-up job** for every imported brand.

## 6. Open decisions

- Which brands first, and does the owner have a contact at each brand to ask for a product export or image kit? An export is more complete than scraping.
- Prices: show MRP, "from" prices, or no price?
- Names for the new categories (for example Bathtubs, Whirlpools & Jacuzzi, Spas & Saunas) and whether they sit under Bathware or Wellness.
- Whether discontinued products should be hidden automatically or reviewed first (recommended: reviewed first).

## 7. The importer (built 6 Dec 2026)

- **Code:** `src/lib/topup/` (one adapter per site: Jaquar, Artize, Essco, Motto), `scripts/topup.ts`, `src/app/api/cron/topup/route.ts`, `vercel.json`.
- **Preview (writes nothing):** `npm run topup -- --brand=artize --limit=25`. It writes `topup-review.csv`.
- **Save drafts:** add `--apply`; use `--limit=all` for the whole backlog. New products are saved **hidden** (status DRAFT, needs review) with their image copied to our S3 storage and a suggested category. Run ids are logged in `topup-created.jsonl` so a run can be undone.
- **Review:** products appear in the admin as drafts that need review. Check the category, then publish.
- **Safe to repeat:** a product is new only if its page is not already stored; existing products are never changed. Pages found not to be products, or dead links, are remembered in the `Setting` table (`topup.notproduct.<brand>`).
- **Schedule:** Vercel calls `/api/cron/topup` daily at 03:00 UTC (`vercel.json`). Each run visits one brand (rotating) and opens at most 40 pages, so a busy month is caught up within days; with nothing new it only reads the site map. For Motto, which has no sitemap, each run starts at a different size section.
- **Needed on Vercel:** set the environment variable `CRON_SECRET` (any long random string), plus the existing database and AWS variables. Without `CRON_SECRET` the route refuses every request. The function needs a duration of up to 300 seconds, which depends on the Vercel plan.
- **To change the schedule:** edit `schedule` in `vercel.json` (for example `0 3 1 * *` for the 1st of each month).
- **Not covered yet:** detecting products a brand has withdrawn, and refreshing prices of existing products. New brands need a new adapter (about an hour each).

import { prisma } from "@/lib/prisma";
import { fetchAndValidateImage, uploadScrapedImageToS3 } from "@/lib/media/scraper-pipeline";
import { ADAPTERS } from "./adapters";
import { politeGet } from "./http";
import { suggestCategorySlug } from "./category";
import type { BrandKey, ScrapedProduct } from "./types";

/**
 * Brand-site top-up.
 *
 * Works out which products a brand's website lists that the catalogue does not
 * hold, then fetches those pages. Nothing is stored between runs except a list
 * of pages already found not to be products, so a run can stop at any point
 * and the next one carries on. New products are always saved as hidden drafts
 * that need review; existing products are never touched.
 */

export interface TopupRow {
  brand: BrandKey;
  url: string;
  outcome: "new" | "created" | "skipped" | "failed";
  note: string;
  product?: ScrapedProduct;
  categorySlug?: string | null;
}

export interface TopupReport {
  brand: BrandKey;
  listed: number;
  alreadyHave: number;
  candidates: number;
  checked: number;
  created: number;
  notProducts: number;
  failed: number;
  remaining: number;
  createdIds: string[];
  rows: TopupRow[];
}

export interface TopupOptions {
  brand: BrandKey;
  /** Most pages to open this run. */
  limit: number;
  /** Write drafts. Without it, nothing is stored. */
  apply: boolean;
  /** Stop starting new work after this many milliseconds. */
  budgetMs?: number;
}

const skipKey = (brand: BrandKey) => `topup.notproduct.${brand}`;

async function loadSkipped(brand: BrandKey): Promise<Set<string>> {
  const row = await prisma.setting.findUnique({ where: { key: skipKey(brand) } });
  return new Set(Array.isArray(row?.value) ? (row.value as string[]) : []);
}

async function saveSkipped(brand: BrandKey, keys: Set<string>) {
  const value = [...keys];
  await prisma.setting.upsert({ where: { key: skipKey(brand) }, create: { key: skipKey(brand), value }, update: { value } });
}

const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

export async function runTopup(opts: TopupOptions): Promise<TopupReport> {
  const started = Date.now();
  const adapter = ADAPTERS[opts.brand];
  const brand = await prisma.brand.findFirst({ where: { name: adapter.brandName, deletedAt: null } });
  if (!brand) throw new Error(`Brand "${adapter.brandName}" is not in the database.`);

  const mine = await prisma.product.findMany({
    where: { brandId: brand.id },
    select: { sourceProductUrl: true, productCode: true, sku: true },
  });
  const haveKeys = new Set(mine.filter((p) => p.sourceProductUrl).map((p) => adapter.urlKey(p.sourceProductUrl!)));
  const haveCodes = new Set(mine.flatMap((p) => [p.productCode, p.sku]).filter((c): c is string => !!c).map((c) => c.toUpperCase()));
  const skipped = await loadSkipped(opts.brand);

  const listed = await adapter.discover({ deadline: opts.budgetMs ? started + opts.budgetMs * 0.6 : undefined });
  const candidates = listed
    .filter((u) => {
      const key = adapter.urlKey(u);
      return !haveKeys.has(key) && !skipped.has(key);
    })
    .sort((a, b) => (adapter.priority?.(a) ?? 0) - (adapter.priority?.(b) ?? 0));
  // Motto reuses a product name across sizes, so only the site's own id identifies one.
  const identifiedByCode = opts.brand !== "motto";

  const report: TopupReport = {
    brand: opts.brand, listed: listed.length, alreadyHave: listed.length - candidates.length,
    candidates: candidates.length, checked: 0, created: 0, notProducts: 0, failed: 0, remaining: 0, createdIds: [], rows: [],
  };

  const categories = await prisma.category.findMany({ where: { deletedAt: null }, select: { id: true, slug: true, name: true } });
  const bySlug = new Map(categories.map((c) => [c.slug, c]));
  let skippedChanged = false;

  for (const url of candidates) {
    if (report.checked >= opts.limit || (opts.budgetMs && Date.now() - started > opts.budgetMs)) break;
    report.checked++;
    const key = adapter.urlKey(url);
    try {
      const parsed = adapter.parse(await politeGet(url), url);
      if (!parsed) {
        report.notProducts++;
        skipped.add(key);
        skippedChanged = true;
        report.rows.push({ brand: opts.brand, url, outcome: "skipped", note: "not a product page" });
        continue;
      }
      if (identifiedByCode && haveCodes.has(parsed.code)) {
        report.rows.push({ brand: opts.brand, url, outcome: "skipped", note: `code ${parsed.code} already in the catalogue`, product: parsed });
        skipped.add(key);
        skippedChanged = true;
        continue;
      }

      const suggestion = suggestCategorySlug(parsed.categoryHints);
      const category = suggestion ? bySlug.get(suggestion.slug) : undefined;
      const row: TopupRow = { brand: opts.brand, url, outcome: "new", note: suggestion ? `category ${suggestion.slug} from ${suggestion.because}` : "no category match", product: parsed, categorySlug: category?.slug ?? null };

      if (opts.apply) {
        let hosted: string | null = null;
        let imageNote = "no image on the page";
        if (parsed.imageUrl) {
          const img = await fetchAndValidateImage(parsed.imageUrl);
          if (img.valid && img.buffer && img.contentType) {
            hosted = await uploadScrapedImageToS3(img.buffer, img.contentType, `${opts.brand}/${slugify(parsed.code)}`, parsed.code);
            imageNote = "";
          } else imageNote = img.error ?? "image failed";
        }

        let slug = identifiedByCode ? `${opts.brand}-${slugify(parsed.code)}` : `${opts.brand}-${slugify(parsed.code)}-${key}`;
        if (await prisma.product.findUnique({ where: { slug }, select: { id: true } })) slug += `-${Math.random().toString(36).slice(2, 6)}`;

        await prisma.product.create({
          data: {
            slug,
            name: parsed.name,
            // The catalogue's legacy "collection" string follows the category name.
            collection: parsed.collection ?? category?.name ?? null,
            description: parsed.description,
            finish: parsed.finish,
            color: parsed.color,
            size: parsed.size,
            material: parsed.material,
            productCode: parsed.code,
            sku: identifiedByCode ? parsed.code : null,
            importKey: `${opts.brand.toUpperCase()}__${identifiedByCode ? parsed.code : key}`,
            sourceWebsite: opts.brand,
            sourceProductUrl: url,
            sourceImageUrl: parsed.imageUrl,
            lifestyleImage: hosted,
            images: hosted ? [hosted] : [],
            mrp: parsed.mrp,
            specifications: parsed.range ? [{ key: "Range", value: parsed.range }] : undefined,
            brandId: brand.id,
            categoryId: category?.id ?? null,
            status: "DRAFT",
            published: false,
            needsReview: true,
            reviewReason: `New from ${opts.brand} top-up ${new Date().toISOString().slice(0, 10)}: ${row.note}${imageNote ? `; ${imageNote}` : ""}`,
          },
        });
        const created = await prisma.product.findUnique({ where: { slug }, select: { id: true } });
        if (created) report.createdIds.push(created.id);
        haveCodes.add(parsed.code);
        report.created++;
        row.outcome = "created";
      }
      report.rows.push(row);
    } catch (err) {
      const message = err instanceof Error ? err.message : "unknown error";
      // A page the site itself lists but cannot serve is remembered, not retried every run.
      if (/HTTP 404/.test(message)) {
        skipped.add(key);
        skippedChanged = true;
      }
      report.failed++;
      report.rows.push({ brand: opts.brand, url, outcome: "failed", note: message });
    }
  }

  if (opts.apply && skippedChanged) await saveSkipped(opts.brand, skipped);
  report.remaining = Math.max(0, candidates.length - report.checked);
  return report;
}

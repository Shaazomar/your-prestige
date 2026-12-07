import { prisma } from "@/lib/prisma";
import { PUBLIC_PRODUCT_WHERE } from "@/lib/products";
import { buildIndex, search, type Ranked, type SearchIndex } from "./engine";

/**
 * The published catalogue's searchable fields, held in memory: a search is
 * then a few milliseconds of matching instead of a dozen database scans. It
 * refreshes every few minutes in the background; results are always fetched
 * from the database afterwards, so an unpublished product never shows.
 */
const TTL_MS = 5 * 60_000;
let current: { at: number; index: SearchIndex } | null = null;
let loading: Promise<SearchIndex> | null = null;

async function load(): Promise<SearchIndex> {
  const [rows, variants] = await Promise.all([
    prisma.product.findMany({
      where: PUBLIC_PRODUCT_WHERE,
      select: {
        id: true, name: true, collection: true, productCode: true, sku: true, size: true, color: true, finish: true,
        material: true, featured: true, viewCount: true,
        brand: { select: { name: true } },
        category: { select: { name: true, parent: { select: { name: true } } } },
      },
    }),
    // Hand-created table that a database may not have (see prisma/sql).
    prisma.productVariant.findMany({ select: { productId: true, sku: true } }).catch(() => []),
  ]);

  const variantCodes = new Map<string, string[]>();
  for (const v of variants) {
    if (v.sku) variantCodes.set(v.productId, [...(variantCodes.get(v.productId) ?? []), v.sku]);
  }

  return buildIndex(
    rows.map((r) => ({
      id: r.id,
      name: r.name,
      brand: r.brand?.name ?? "",
      category: r.category?.name ?? "",
      parentCategory: r.category?.parent?.name ?? "",
      collection: r.collection ?? "",
      codes: [r.productCode, r.sku, ...(variantCodes.get(r.id) ?? [])].filter((c): c is string => !!c),
      size: r.size ?? "",
      color: r.color ?? "",
      finish: r.finish ?? "",
      material: r.material ?? "",
      featured: r.featured,
      views: r.viewCount,
    }))
  );
}

function refresh(): Promise<SearchIndex> {
  loading ??= load()
    .then((index) => {
      current = { at: Date.now(), index };
      return index;
    })
    .finally(() => {
      loading = null;
    });
  return loading;
}

/** Product ids matching the query, best first. */
export async function searchIds(query: string): Promise<Ranked> {
  if (current) {
    if (Date.now() - current.at > TTL_MS) void refresh().catch((err) => console.error("search index refresh failed:", err));
    return search(current.index, query);
  }
  return search(await refresh(), query);
}

import { prisma } from "@/lib/prisma";
import { resolveImageRef } from "@/lib/s3-url";
import { toCatalogProduct, PRODUCT_INCLUDE, PUBLIC_PRODUCT_WHERE } from "@/lib/products";

/**
 * The upright clips in the home page video rail. They are ordinary `Video`
 * rows filed under this category; `description` holds the products the clip
 * sells (see `parseProductRefs`).
 */
export const SHOWCASE_CATEGORY = "home-showcase";
export const MAX_VIDEO_PRODUCTS = 8;

export interface ShopProduct {
  id: string;
  name: string;
  brand: string;
  image: string;
  href: string;
}

export interface ShowcaseVideo {
  id: string;
  title: string;
  url: string;
  poster: string | null;
  products: ShopProduct[];
}

/**
 * A JSON list of product ids. Clips added before products could be picked
 * hold a single product page path instead, which still works.
 */
export function parseProductRefs(description: string | null): { ids: string[]; slug: string | null } {
  if (!description) return { ids: [], slug: null };
  if (description.startsWith("/products/")) return { ids: [], slug: description.split("/").filter(Boolean).pop() ?? null };
  try {
    const parsed: unknown = JSON.parse(description);
    return { ids: Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : [], slug: null };
  } catch {
    return { ids: [], slug: null };
  }
}

export function toShopProduct(row: Parameters<typeof toCatalogProduct>[0]): ShopProduct {
  const p = toCatalogProduct(row);
  return { id: row.id, name: p.name, brand: p.brand, image: p.lifestyleImage, href: `/products/${p.category}/${p.slug}` };
}

/** The published products behind several clips, fetched in one query. */
export async function productsForRefs(descriptions: (string | null)[]): Promise<ShopProduct[][]> {
  const refs = descriptions.map(parseProductRefs);
  const ids = [...new Set(refs.flatMap((r) => r.ids))];
  const slugs = refs.map((r) => r.slug).filter((s): s is string => !!s);
  if (!ids.length && !slugs.length) return refs.map(() => []);

  const rows = await prisma.product.findMany({
    where: { AND: [PUBLIC_PRODUCT_WHERE, { OR: [{ id: { in: ids } }, { slug: { in: slugs } }] }] },
    include: PRODUCT_INCLUDE,
  });
  const byId = new Map(rows.map((r) => [r.id, r]));
  const bySlug = new Map(rows.map((r) => [r.slug, r]));
  return refs.map((r) =>
    (r.slug ? [bySlug.get(r.slug)] : r.ids.map((id) => byId.get(id)))
      .filter((x): x is (typeof rows)[number] => !!x)
      .map(toShopProduct)
  );
}

export async function getShowcaseVideos(): Promise<ShowcaseVideo[]> {
  try {
    const rows = await prisma.video.findMany({
      where: { category: SHOWCASE_CATEGORY, provider: "UPLOAD", published: true, deletedAt: null },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
      take: 24,
    });
    // A product lookup problem hides the shop buttons, never the videos.
    const products = await productsForRefs(rows.map((r) => r.description)).catch(() => rows.map(() => []));
    return rows.map((r, i) => ({
      id: r.id,
      title: r.title,
      url: resolveImageRef(r.url) || r.url,
      poster: resolveImageRef(r.thumbnail) || null,
      products: products[i],
    }));
  } catch {
    return [];
  }
}

import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getBrands } from "@/lib/brands";
import { getSectionCategories } from "@/lib/brands";
import { getCategorySubtreeIds } from "@/lib/category-tree";
import {
  PRODUCT_INCLUDE,
  PUBLIC_PRODUCT_WHERE,
  FALLBACK_IMAGE,
  hasProductImage,
  toCatalogProduct,
} from "@/lib/products";

/**
 * Storefront discovery data — the one read model behind the mega menu, the
 * homepage category mosaic, the brands directory and the shop's category
 * rail.
 *
 * Everything here is derived from the live catalogue: categories, brands,
 * real published-product counts, and a representative product photograph for
 * each category and brand (neither table carries its own imagery today, so a
 * card would otherwise be a blank swatch). Nothing is hardcoded, so a
 * category or brand added in the admin appears in every one of those surfaces
 * without a code change.
 *
 * Read-only. Cached for ten minutes because the site layout calls it on every
 * request for the navigation.
 */

export interface StorefrontCategory {
  slug: string;
  name: string;
  href: string;
  count: number;
  image: string | null;
}

export interface StorefrontSection {
  slug: string;
  name: string;
  href: string;
  count: number;
  categories: StorefrontCategory[];
  image: string | null;
}

export interface StorefrontBrand {
  slug: string;
  name: string;
  href: string;
  count: number;
  logo: string | null;
  shortDescription: string | null;
  /** The section (bathware/tiles) that holds most of this brand's range. */
  section: "bathware" | "tiles" | "other";
  /** Up to three product photographs, most popular first. */
  images: string[];
  /**
   * Categories this brand has published products in, with counts. `href` is
   * the section's category page filtered to the brand — the dedicated
   * `/brands/[slug]/[category]` route depends on `Category.brandId`, which the
   * production database does not have yet, so it 404s there.
   */
  categories: { slug: string; name: string; count: number; href: string }[];
}

export interface StorefrontData {
  hasCollections: boolean;
  hasTestimonials: boolean;
  hasProjects: boolean;
  sections: StorefrontSection[];
  /** Brands with published products, largest range first. */
  brands: StorefrontBrand[];
  /** Brands carried in the showrooms with no products online yet, A–Z. */
  otherBrands: { slug: string; name: string; href: string; logo: string | null }[];
  totalProducts: number;
}

const SECTION_DEFS = [
  { slug: "bathware", name: "Bathware", href: "/bathware" },
  { slug: "tiles", name: "Tiles", href: "/tiles" },
] as const;

/** Admin QA leftovers ("Test Brand 802345") — never shown on the public site. */
const isTestRow = (name: string, slug: string) => /^test[\s-]/i.test(name) || /^test-/i.test(slug);

function imageOf(row: Parameters<typeof toCatalogProduct>[0]): string | null {
  if (!hasProductImage(row)) return null;
  const img = toCatalogProduct(row).lifestyleImage;
  return img && img !== FALLBACK_IMAGE ? img : null;
}

/** The most-viewed product image inside a set of category ids. */
async function representativeImage(categoryIds: string[], brandId?: string): Promise<string | null> {
  if (categoryIds.length === 0) return null;
  const rows = await prisma.product.findMany({
    where: { ...PUBLIC_PRODUCT_WHERE, categoryId: { in: categoryIds }, ...(brandId ? { brandId } : {}) },
    include: PRODUCT_INCLUDE,
    orderBy: [{ featured: "desc" }, { viewCount: "desc" }, { createdAt: "desc" }],
    take: 4,
  });
  for (const r of rows) {
    const img = imageOf(r);
    if (img) return img;
  }
  return null;
}

async function loadStorefront(): Promise<StorefrontData> {
  const [brandsAll, ...sectionLists] = await Promise.all([
    getBrands(),
    ...SECTION_DEFS.map((s) => getSectionCategories(s.slug)),
  ]);

  // ——— Sections + categories ———
  const sections: StorefrontSection[] = await Promise.all(
    SECTION_DEFS.map(async (def, i) => {
      const cats = sectionLists[i];
      const categories = await Promise.all(
        cats.map(async (c) => ({
          slug: c.slug,
          name: c.name,
          href: `${def.href}/${c.slug}`,
          count: c.count,
          image: await representativeImage(await getCategorySubtreeIds(c.slug)),
        }))
      );
      const sectionIds = await getCategorySubtreeIds(def.slug);
      const count = sectionIds.length
        ? await prisma.product.count({ where: { ...PUBLIC_PRODUCT_WHERE, categoryId: { in: sectionIds } } })
        : 0;
      return {
        ...def,
        count,
        categories,
        image: categories[0]?.image ?? (await representativeImage(sectionIds)),
      };
    })
  );

  // Which section each category id belongs to, to bucket brands.
  const sectionOfCategory = new Map<string, "bathware" | "tiles">();
  for (const def of SECTION_DEFS) {
    for (const id of await getCategorySubtreeIds(def.slug)) sectionOfCategory.set(id, def.slug);
  }

  // ——— Brands ———
  const stocked = brandsAll.filter((b) => b.productCount > 0 && !isTestRow(b.name, b.slug));
  const pairs = await prisma.product.groupBy({
    by: ["brandId", "categoryId"],
    where: { ...PUBLIC_PRODUCT_WHERE, brandId: { in: stocked.map((b) => b.id) }, categoryId: { not: null } },
    _count: { _all: true },
  });
  const catIds = [...new Set(pairs.map((p) => p.categoryId!).filter(Boolean))];
  const catRows = catIds.length
    ? await prisma.category.findMany({ where: { id: { in: catIds } }, select: { id: true, slug: true, name: true } })
    : [];
  const catById = new Map(catRows.map((c) => [c.id, c]));

  const brands: StorefrontBrand[] = await Promise.all(
    stocked.map(async (b) => {
      const mine = pairs.filter((p) => p.brandId === b.id && p.categoryId);
      let bath = 0;
      let tiles = 0;
      for (const p of mine) {
        const s = sectionOfCategory.get(p.categoryId!);
        if (s === "bathware") bath += p._count._all;
        if (s === "tiles") tiles += p._count._all;
      }
      // Products chosen in admin lead; the popular ones fill any gap, so a brand
      // with nothing chosen looks as it did before.
      const chosen = Array.isArray(b.featuredProductIds) ? b.featuredProductIds.filter((x): x is string => typeof x === "string") : [];
      const [picked, popular] = await Promise.all([
        chosen.length
          ? prisma.product.findMany({ where: { ...PUBLIC_PRODUCT_WHERE, brandId: b.id, id: { in: chosen } }, include: PRODUCT_INCLUDE })
          : Promise.resolve([]),
        prisma.product.findMany({
          where: { ...PUBLIC_PRODUCT_WHERE, brandId: b.id },
          include: PRODUCT_INCLUDE,
          orderBy: [{ featured: "desc" }, { viewCount: "desc" }, { createdAt: "desc" }],
          take: 8,
        }),
      ]);
      picked.sort((x, y) => chosen.indexOf(x.id) - chosen.indexOf(y.id));
      const rows = [...picked, ...popular];
      const images = [...new Set(rows.map(imageOf).filter((x): x is string => !!x))].slice(0, 3);
      return {
        slug: b.slug,
        name: b.name,
        href: `/brands/${b.slug}`,
        count: b.productCount,
        logo: b.logo,
        shortDescription: b.shortDescription,
        section: bath === 0 && tiles === 0 ? "other" : bath >= tiles ? "bathware" : "tiles",
        images,
        categories: mine
          .map((p) => {
            const c = catById.get(p.categoryId!);
            if (!c) return null;
            const section = SECTION_DEFS.find((d) => d.slug === sectionOfCategory.get(p.categoryId!));
            const q = `?brand=${encodeURIComponent(b.name)}`;
            const href = !section
              ? `/products${q}`
              : c.slug === section.slug
                ? `${section.href}${q}`
                : `${section.href}/${c.slug}${q}`;
            return { slug: c.slug, name: c.name, count: p._count._all, href };
          })
          .filter((c): c is StorefrontBrand["categories"][number] => !!c)
          .sort((x, y) => y.count - x.count),
      } satisfies StorefrontBrand;
    })
  );
  brands.sort((a, b) => b.count - a.count);

  const otherBrands = brandsAll
    .filter((b) => b.productCount === 0 && !isTestRow(b.name, b.slug))
    .map((b) => ({ slug: b.slug, name: b.name, href: `/brands/${b.slug}`, logo: b.logo }))
    .sort((a, b) => a.name.localeCompare(b.name));

  const totalProducts = await prisma.product.count({ where: PUBLIC_PRODUCT_WHERE });

  const [collectionCount, testimonialCount, projectCount] = await Promise.all([
    // Same rule as the collections page: a range with no products is not shown.
    prisma.collection.count({
      where: { published: true, deletedAt: null, products: { some: { published: true, deletedAt: null } } },
    }),
    prisma.testimonial.count({ where: { published: true, deletedAt: null } }),
    prisma.project.count({ where: { published: true, deletedAt: null } }),
  ]);

  return {
    sections,
    brands,
    otherBrands,
    totalProducts,
    hasCollections: collectionCount > 0,
    hasTestimonials: testimonialCount > 0,
    hasProjects: projectCount > 0,
  };
}

const EMPTY: StorefrontData = { sections: [], brands: [], otherBrands: [], totalProducts: 0, hasCollections: false, hasTestimonials: false, hasProjects: false };

const cachedStorefront = unstable_cache(loadStorefront, ["storefront-v6"], {
  revalidate: 600,
  tags: ["storefront", "products", "brands", "categories"],
});

/**
 * Never throws: the navigation renders on every page, and a database blip
 * must degrade it to plain links rather than take the site down.
 */
export async function getStorefront(): Promise<StorefrontData> {
  try {
    return await cachedStorefront();
  } catch {
    return EMPTY;
  }
}

export { SPACES } from "@/lib/spaces";

/**
 * Most prominent published products inside one section (`tiles`, `bathware`)
 * or category, for homepage rails. Empty on any failure — a rail is optional.
 */
export async function getSectionProducts(slug: string, limit = 12) {
  try {
    const ids = await getCategorySubtreeIds(slug);
    if (ids.length === 0) return [];
    const rows = await prisma.product.findMany({
      where: { ...PUBLIC_PRODUCT_WHERE, categoryId: { in: ids } },
      include: PRODUCT_INCLUDE,
      orderBy: [{ featured: "desc" }, { viewCount: "desc" }, { createdAt: "desc" }],
      take: limit * 2,
    });
    return rows.filter(hasProductImage).map(toCatalogProduct).slice(0, limit);
  } catch {
    return [];
  }
}

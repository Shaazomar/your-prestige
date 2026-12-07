import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { toCatalogProduct, PRODUCT_INCLUDE, PUBLIC_PRODUCT_WHERE } from "@/lib/products";
import { getStorefront } from "@/lib/storefront";
import { searchIds } from "@/lib/search";
import { labelMatches } from "@/lib/search/engine";

/**
 * Search-as-you-type suggestions: brands, categories and the best-matching
 * products. Matching happens in memory (lib/search); the database is asked
 * only for the handful of products shown.
 */

export interface SuggestBrand {
  slug: string;
  name: string;
  count: number;
}

export interface SuggestCategory {
  slug: string;
  name: string;
  href: string;
}

export interface SuggestResponse {
  brands: SuggestBrand[];
  products: ReturnType<typeof toCatalogProduct>[];
  categories: SuggestCategory[];
  /** Every product that matches, not just those listed. */
  total: number;
  /** Set when a typo was corrected. */
  corrected: string | null;
}

const EMPTY: SuggestResponse = { brands: [], products: [], categories: [], total: 0, corrected: null };

export async function GET(req: NextRequest) {
  const q = (req.nextUrl.searchParams.get("q") ?? "").trim().slice(0, 100);

  try {
    // Brands and categories (with their counts and page links) are already
    // cached for the navigation.
    const store = await getStorefront();

    if (!q) {
      const products = await prisma.product.findMany({
        where: { ...PUBLIC_PRODUCT_WHERE, featured: true },
        include: PRODUCT_INCLUDE,
        orderBy: { viewCount: "desc" },
        take: 4,
      });
      const body: SuggestResponse = {
        ...EMPTY,
        brands: store.brands.slice(0, 5).map((b) => ({ slug: b.slug, name: b.name, count: b.count })),
        products: products.map(toCatalogProduct),
      };
      return NextResponse.json(body, { headers: { "Cache-Control": "public, max-age=60" } });
    }

    const { ids, corrected } = await searchIds(q);
    const top = ids.slice(0, 6);
    const rows = top.length
      ? await prisma.product.findMany({ where: { ...PUBLIC_PRODUCT_WHERE, id: { in: top } }, include: PRODUCT_INCLUDE })
      : [];
    rows.sort((a, b) => top.indexOf(a.id) - top.indexOf(b.id));

    const term = corrected ?? q;
    const categories = new Map<string, SuggestCategory>();
    for (const section of store.sections) {
      if (labelMatches(section.name, term)) categories.set(section.href, { slug: section.slug, name: section.name, href: section.href });
      for (const c of section.categories) {
        if (labelMatches(c.name, term)) categories.set(c.href, { slug: c.slug, name: c.name, href: c.href });
      }
    }

    const body: SuggestResponse = {
      brands: store.brands
        .filter((b) => labelMatches(b.name, term))
        .slice(0, 4)
        .map((b) => ({ slug: b.slug, name: b.name, count: b.count })),
      categories: [...categories.values()].slice(0, 4),
      products: rows.map(toCatalogProduct),
      total: ids.length,
      corrected,
    };
    return NextResponse.json(body, { headers: { "Cache-Control": "public, max-age=60" } });
  } catch (err) {
    console.error("search suggest failed:", err);
    return NextResponse.json(EMPTY);
  }
}

import { prisma } from "@/lib/prisma";
import { getCategorySubtreeIds } from "@/lib/category-tree";
import { hasProductImage, PRODUCT_INCLUDE, PUBLIC_PRODUCT_WHERE, toCatalogProduct } from "@/lib/products";
import type { Application, CatalogProduct } from "@/lib/catalog";

const ROOMS: Record<string, { tag?: Application; categories: string[] }> = {
  "living-room": { tag: "Living Room", categories: ["tiles"] },
  kitchen: { tag: "Kitchen", categories: ["faucets", "tiles"] },
  bathroom: { tag: "Bathroom", categories: ["sanitary", "faucets", "showers"] },
  bedroom: { tag: "Bedroom", categories: ["tiles"] },
  outdoor: { tag: "Outdoor", categories: ["tiles"] },
  commercial: { tag: "Commercial", categories: ["tiles"] },
  hospitality: { tag: "Hotel", categories: ["tiles"] },
  healthcare: { tag: "Hospital", categories: ["tiles"] },
  education: { categories: ["tiles"] },
  office: { tag: "Office", categories: ["tiles"] },
};

const LIMIT = 12;
const order = [{ featured: "desc" as const }, { viewCount: "desc" as const }, { createdAt: "desc" as const }];

/**
 * Products tagged for this room in admin. While none are tagged, a spread from
 * the categories the room is usually fitted with, flagged `tagged: false` so
 * the page does not claim they are rated for it.
 */
export async function getRoomProducts(slug: string): Promise<{ products: CatalogProduct[]; tagged: boolean }> {
  const room = ROOMS[slug];
  if (!room) return { products: [], tagged: false };
  try {
    if (room.tag) {
      const rows = await prisma.product.findMany({
        where: { AND: [PUBLIC_PRODUCT_WHERE, { applications: { array_contains: [room.tag] } }] },
        include: PRODUCT_INCLUDE,
        orderBy: order,
        take: LIMIT,
      });
      if (rows.length) return { products: rows.filter(hasProductImage).map(toCatalogProduct), tagged: true };
    }
    const perCategory = Math.ceil(LIMIT / room.categories.length);
    const groups = await Promise.all(
      room.categories.map(async (category) =>
        prisma.product.findMany({
          where: { AND: [PUBLIC_PRODUCT_WHERE, { categoryId: { in: await getCategorySubtreeIds(category) } }] },
          include: PRODUCT_INCLUDE,
          orderBy: order,
          take: perCategory,
        })
      )
    );
    return { products: groups.flat().filter(hasProductImage).map(toCatalogProduct), tagged: false };
  } catch {
    return { products: [], tagged: false };
  }
}

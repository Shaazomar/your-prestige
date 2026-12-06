import { cache } from "react";
import { prisma } from "@/lib/prisma";

export interface OfferItem {
  id: string;
  title: string;
  body: string;
  tag: string;
  banner?: string | null;
}

/** How each offer type reads on the badge. */
const TYPE_LABEL: Record<string, string> = {
  FEATURED: "Featured",
  SEASONAL: "Seasonal",
  FESTIVAL: "Festive",
  LIMITED_TIME: "Limited time",
  PRODUCT: "Product offer",
  COLLECTION: "Collection offer",
  CATEGORY: "Category offer",
};

/**
 * Active offers from Admin → Offers, and nothing else. An empty list means
 * there are no offers right now and the page says so; it never fills the gap
 * with built-in copy the business may not stand behind.
 */
export const getActiveOffers = cache(async (): Promise<OfferItem[]> => {
  try {
    const rows = await prisma.offer.findMany({
      where: { status: "ACTIVE", deletedAt: null },
      orderBy: [{ priority: "desc" }, { createdAt: "asc" }],
    });
    return rows.map((r) => ({
      id: r.id,
      title: r.name,
      body: r.description ?? "",
      tag: TYPE_LABEL[r.type] ?? "Offer",
      banner: r.banner,
    }));
  } catch (err) {
    console.error("getActiveOffers failed:", err);
    return [];
  }
});

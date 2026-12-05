import { prisma } from "@/lib/prisma";
import { resolveImageRef } from "@/lib/s3-url";

/**
 * The upright clips in the home page video rail. They are ordinary `Video`
 * rows filed under this category; `description` holds the optional product
 * page the clip links to.
 */
export const SHOWCASE_CATEGORY = "home-showcase";

export interface ShowcaseVideo {
  id: string;
  title: string;
  url: string;
  poster: string | null;
  productPath: string | null;
}

export async function getShowcaseVideos(): Promise<ShowcaseVideo[]> {
  try {
    const rows = await prisma.video.findMany({
      where: { category: SHOWCASE_CATEGORY, provider: "UPLOAD", published: true, deletedAt: null },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
      take: 24,
    });
    return rows.map((r) => ({
      id: r.id,
      title: r.title,
      url: resolveImageRef(r.url) || r.url,
      poster: resolveImageRef(r.thumbnail) || null,
      productPath: r.description?.startsWith("/products/") ? r.description : null,
    }));
  } catch {
    return [];
  }
}

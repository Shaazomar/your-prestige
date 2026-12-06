import { prisma } from "@/lib/prisma";
import type { DriftWallItem } from "@/components/ui/DriftWall";

/**
 * Gallery photos for /gallery, from Admin → Gallery only. No photos means an
 * empty gallery, never a built-in set the admin cannot remove.
 */
export async function getGalleryItems(): Promise<DriftWallItem[]> {
  try {
    // 1. Check custom GalleryItem records in CMS
    const cmsItems = await prisma.galleryItem.findMany({
      // Photos in an album follow it: unpublishing or deleting the album in
      // admin hides them from the site too.
      where: {
        deletedAt: null,
        OR: [{ albumId: null }, { album: { published: true, deletedAt: null } }],
      },
      orderBy: { sortOrder: "asc" },
      select: {
        url: true,
        alt: true,
      },
    });

    return cmsItems.map((item, index) => ({
      image: item.url,
      title: item.alt || `Prestige Surface ${index + 1}`,
    }));
  } catch (e) {
    console.error("Error fetching CMS gallery items:", e);
    return [];
  }
}

import { cache } from "react";
import { prisma } from "@/lib/prisma";
import { resolveImageRef } from "@/lib/s3-url";

export interface ShowroomPost {
  id: string;
  type: "UPDATE" | "OFFER" | "EVENT";
  title: string;
  body: string | null;
  image: string | null;
  ctaLabel: string | null;
  ctaUrl: string | null;
  startsAt: Date | null;
  endsAt: Date | null;
}

/**
 * Posts entered under Admin → Google Posts, shown on a showroom's page:
 * its own posts plus those not tied to any showroom. Only published posts
 * whose date window (if any) includes today.
 */
export const getShowroomPosts = cache(async (showroomId: string | null): Promise<ShowroomPost[]> => {
  const now = new Date();
  try {
    const rows = await prisma.googlePost.findMany({
      where: {
        published: true,
        deletedAt: null,
        OR: [{ showroomId: null }, ...(showroomId ? [{ showroomId }] : [])],
        AND: [
          { OR: [{ startsAt: null }, { startsAt: { lte: now } }] },
          { OR: [{ endsAt: null }, { endsAt: { gte: now } }] },
        ],
      },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
      take: 6,
    });
    return rows.map((r) => ({
      id: r.id,
      type: (["UPDATE", "OFFER", "EVENT"].includes(r.type) ? r.type : "UPDATE") as ShowroomPost["type"],
      title: r.title,
      body: r.body,
      image: resolveImageRef(r.image),
      ctaLabel: r.ctaLabel,
      ctaUrl: r.ctaUrl,
      startsAt: r.startsAt,
      endsAt: r.endsAt,
    }));
  } catch {
    return [];
  }
});

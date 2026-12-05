import { cache } from "react";
import { prisma } from "@/lib/prisma";

export interface TestimonialItem {
  id: string;
  name: string;
  role: string;
  quote: string;
  rating: number;
  image?: string | null;
}

/** Only what has been added in admin: no sample quotes standing in for customers. */
export const getPublishedTestimonials = cache(async (): Promise<TestimonialItem[]> => {
  try {
    const rows = await prisma.testimonial.findMany({
      where: { published: true, deletedAt: null },
      orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
    });
    return rows.map((r) => ({
      id: r.id,
      name: r.name,
      role: r.role || "Client",
      quote: r.quote,
      rating: r.rating || 5,
      image: r.image || r.authorPhoto,
    }));
  } catch {
    return [];
  }
});

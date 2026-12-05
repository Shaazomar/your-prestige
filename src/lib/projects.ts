import { prisma } from "@/lib/prisma";
import { resolveImageRef } from "@/lib/s3-url";

export interface PortfolioProject {
  slug: string;
  title: string;
  type: string;
  location: string | null;
  year: string | null;
  description: string | null;
  images: string[];
  video: string | null;
}

/** Published projects from admin, featured first. */
export async function getPublishedProjects(): Promise<PortfolioProject[]> {
  try {
    const rows = await prisma.project.findMany({
      where: { published: true, deletedAt: null },
      orderBy: [{ featured: "desc" }, { completionDate: { sort: "desc", nulls: "last" } }, { createdAt: "desc" }],
    });
    return rows.map((r) => ({
      slug: r.slug,
      title: r.title,
      type: r.type,
      location: r.location,
      year: r.year || (r.completionDate ? String(r.completionDate.getFullYear()) : null),
      description: r.description,
      images: (Array.isArray(r.images) ? r.images : [])
        .map((src) => (typeof src === "string" ? resolveImageRef(src) : null))
        .filter((src): src is string => !!src),
      video: r.video,
    }));
  } catch {
    return [];
  }
}

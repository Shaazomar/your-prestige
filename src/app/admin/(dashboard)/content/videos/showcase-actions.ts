"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/rbac";
import { logAudit } from "@/lib/audit";
import { SHOWCASE_CATEGORY } from "@/lib/showcase-videos";

const IN_RAIL = { category: SHOWCASE_CATEGORY, deletedAt: null } as const;

/** Accepts a full address or a path; keeps only a product page path. */
function productPath(input: string): string | null {
  if (!input) return null;
  let path: string;
  try {
    path = new URL(input, "https://site.invalid").pathname;
  } catch {
    path = "";
  }
  if (!path.startsWith("/products/")) throw new Error("The product link must be a product page address (…/products/…).");
  return path;
}

const newVideo = z.object({
  title: z.string().trim().min(2, "Give the video a short title.").max(80),
  url: z.string().trim().max(1000).regex(/^(https:\/\/|\/)/, "Upload a video first."),
  productLink: z.string().trim().max(500),
});

function publish() {
  revalidatePath("/");
  revalidatePath("/admin/preview");
}

export async function listShowcaseVideos() {
  await requirePermission("videos", "view");
  return prisma.video.findMany({
    where: IN_RAIL,
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    select: { id: true, title: true, url: true, description: true, published: true },
  });
}

export async function addShowcaseVideo(input: z.infer<typeof newVideo>) {
  const session = await requirePermission("videos", "create");
  const data = newVideo.parse(input);
  const last = await prisma.video.aggregate({ where: IN_RAIL, _max: { sortOrder: true } });
  const video = await prisma.video.create({
    data: {
      slug: `${SHOWCASE_CATEGORY}-${crypto.randomUUID()}`,
      title: data.title,
      url: data.url,
      description: productPath(data.productLink),
      provider: "UPLOAD",
      category: SHOWCASE_CATEGORY,
      sortOrder: (last._max.sortOrder ?? 0) + 1,
      createdById: session.user.id,
    },
  });
  await logAudit({ action: "video.create", entity: "Video", entityId: video.id, newValue: video });
  publish();
}

/** Soft delete: the file stays in storage and the row can be restored above. */
export async function removeShowcaseVideo(id: string) {
  const session = await requirePermission("videos", "delete");
  await prisma.video.update({ where: { id, category: SHOWCASE_CATEGORY }, data: { deletedAt: new Date() } });
  await logAudit({ action: "video.delete", entity: "Video", entityId: id, meta: { by: session.user.id } });
  publish();
}

/** Moves a clip one place and renumbers the rail, so ties can never stick. */
export async function moveShowcaseVideo(id: string, direction: -1 | 1) {
  await requirePermission("videos", "edit");
  const ids = (await listShowcaseVideos()).map((v) => v.id);
  const from = ids.indexOf(id);
  const to = from + direction;
  if (from < 0 || to < 0 || to >= ids.length) return;
  [ids[from], ids[to]] = [ids[to], ids[from]];
  await prisma.$transaction(ids.map((v, i) => prisma.video.update({ where: { id: v }, data: { sortOrder: i + 1 } })));
  publish();
}

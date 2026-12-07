"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/rbac";
import { logAudit } from "@/lib/audit";
import { SHOWCASE_CATEGORY, MAX_VIDEO_PRODUCTS, productsForRefs, toShopProduct, type ShopProduct } from "@/lib/showcase-videos";
import { PRODUCT_INCLUDE, PUBLIC_PRODUCT_WHERE } from "@/lib/products";
import { searchIds } from "@/lib/search";

const IN_RAIL = { category: SHOWCASE_CATEGORY, deletedAt: null } as const;

const newVideo = z.object({
  title: z.string().trim().min(2, "Give the video a short title.").max(80),
  url: z.string().trim().max(1000).regex(/^(https:\/\/|\/)/, "Upload a video first."),
  productIds: z.array(z.string().min(1).max(50)).max(MAX_VIDEO_PRODUCTS, `Choose up to ${MAX_VIDEO_PRODUCTS} products.`),
});

const stored = (ids: string[]) => (ids.length ? JSON.stringify([...new Set(ids)]) : null);

function publish() {
  revalidatePath("/");
  revalidatePath("/admin/preview");
}

export async function listShowcaseVideos() {
  await requirePermission("videos", "view");
  const rows = await prisma.video.findMany({
    where: IN_RAIL,
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    select: { id: true, title: true, url: true, description: true, published: true },
  });
  const products = await productsForRefs(rows.map((r) => r.description));
  return rows.map((r, i) => ({ id: r.id, title: r.title, url: r.url, published: r.published, products: products[i] }));
}

/** Products to attach to a clip, found the same way the site search finds them. */
export async function findProductsForVideo(query: string): Promise<ShopProduct[]> {
  await requirePermission("videos", "view");
  const ids = (await searchIds(String(query).slice(0, 100))).ids.slice(0, 12);
  if (!ids.length) return [];
  const rows = await prisma.product.findMany({ where: { ...PUBLIC_PRODUCT_WHERE, id: { in: ids } }, include: PRODUCT_INCLUDE });
  rows.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
  return rows.map(toShopProduct);
}

export async function setShowcaseVideoProducts(id: string, productIds: string[]) {
  const session = await requirePermission("videos", "edit");
  const ids = newVideo.shape.productIds.parse(productIds);
  await prisma.video.update({ where: { id, category: SHOWCASE_CATEGORY }, data: { description: stored(ids) } });
  await logAudit({ action: "video.products", entity: "Video", entityId: id, newValue: { productIds: ids }, meta: { by: session.user.id } });
  publish();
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
      description: stored(data.productIds),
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

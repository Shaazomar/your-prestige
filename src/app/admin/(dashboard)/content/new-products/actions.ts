"use server";

import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/rbac";
import { logAudit } from "@/lib/audit";
import { safePaging } from "@/lib/list-params";
import { resolveImageRef } from "@/lib/s3-url";
import { revalidateHomepage, revalidateProduct } from "@/lib/revalidate-content";
import { PRODUCT_INCLUDE } from "@/lib/products";
import type { ListParams, ListResult } from "@/hooks/useAdminList";
import type { Prisma } from "@prisma/client";

export interface NewProductRow {
  id: string;
  name: string;
  code: string | null;
  brandName: string | null;
  brandId: string | null;
  categoryId: string | null;
  mrp: number | null;
  finish: string | null;
  thumbUrl: string | null;
  sourceUrl: string | null;
  note: string | null;
}

/** Hidden products the brand-site top-up has fetched and nobody has approved yet. */
function waitingWhere(params: { search?: string; brandId?: string }): Prisma.ProductWhereInput {
  return {
    deletedAt: null,
    status: "DRAFT",
    sourceProductUrl: { not: null },
    ...(params.brandId ? { brandId: params.brandId } : {}),
    ...(params.search
      ? {
          OR: [
            { name: { contains: params.search, mode: "insensitive" } },
            { sku: { contains: params.search, mode: "insensitive" } },
            { productCode: { contains: params.search, mode: "insensitive" } },
          ],
        }
      : {}),
  };
}

export async function listNewProducts(params: ListParams & { brandId?: string }): Promise<ListResult<NewProductRow>> {
  await requirePermission("products", "view");
  const where = waitingWhere(params);

  const [rows, total] = await Promise.all([
    prisma.product.findMany({
      where,
      select: {
        id: true, name: true, sku: true, productCode: true, finish: true, mrp: true, categoryId: true,
        lifestyleImage: true, sourceProductUrl: true, reviewReason: true, brandId: true,
        brand: { select: { name: true } },
      },
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      ...safePaging(params.page, params.pageSize),
    }),
    prisma.product.count({ where }),
  ]);

  return {
    rows: rows.map((r) => ({
      id: r.id,
      name: r.name,
      code: r.sku ?? r.productCode,
      brandName: r.brand?.name ?? null,
      brandId: r.brandId,
      categoryId: r.categoryId,
      mrp: r.mrp ? Number(r.mrp) : null,
      finish: r.finish,
      thumbUrl: resolveImageRef(r.lifestyleImage),
      sourceUrl: r.sourceProductUrl,
      note: r.reviewReason,
    })),
    total,
  };
}

export async function countNewProducts() {
  await requirePermission("products", "view");
  return prisma.product.count({ where: waitingWhere({}) });
}

/** A new product can go live only with a category and a picture. */
async function publishOne(id: string, userId: string): Promise<"published" | "no-category" | "no-image" | "gone"> {
  const p = await prisma.product.findFirst({ where: { id, ...waitingWhere({}) }, select: { id: true, categoryId: true, lifestyleImage: true } });
  if (!p) return "gone";
  if (!p.categoryId) return "no-category";
  if (!p.lifestyleImage) return "no-image";

  const updated = await prisma.product.update({
    where: { id },
    data: { status: "ACTIVE", published: true, needsReview: false, reviewReason: null, updatedById: userId },
    select: { slug: true, designerPick: true, ...PRODUCT_INCLUDE, brand: { select: { slug: true } } },
  });
  revalidateProduct(updated);
  return "published";
}

export async function publishNewProducts(ids: string[]) {
  const session = await requirePermission("products", "edit");
  const result = { published: 0, noCategory: 0, noImage: 0, gone: 0 };
  for (const id of ids.slice(0, 200)) {
    const outcome = await publishOne(id, session.user.id);
    if (outcome === "published") result.published++;
    else if (outcome === "no-category") result.noCategory++;
    else if (outcome === "no-image") result.noImage++;
    else result.gone++;
  }
  if (result.published) {
    revalidateHomepage();
    await logAudit({ action: "product.publish_new", entity: "Product", meta: { ids: ids.slice(0, 200), ...result } });
  }
  return result;
}

export async function setNewProductCategory(id: string, categoryId: string) {
  const session = await requirePermission("products", "edit");
  const exists = await prisma.category.findFirst({ where: { id: categoryId, deletedAt: null }, select: { id: true } });
  if (!exists) throw new Error("That category no longer exists.");
  await prisma.product.update({ where: { id }, data: { categoryId, updatedById: session.user.id } });
  return { ok: true };
}

/** Removes a fetched product. The top-up remembers it, so it will not come back. */
export async function removeNewProduct(id: string) {
  const session = await requirePermission("products", "delete");
  const p = await prisma.product.findFirst({ where: { id, ...waitingWhere({}) }, select: { id: true } });
  if (!p) throw new Error("This product is no longer waiting for review.");
  await prisma.product.update({ where: { id }, data: { deletedAt: new Date(), deletedById: session.user.id } });
  await logAudit({ action: "product.reject_new", entity: "Product", entityId: id });
  return { ok: true };
}

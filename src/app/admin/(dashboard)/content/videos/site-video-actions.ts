"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/rbac";
import { logAudit } from "@/lib/audit";
import { revalidateBrand } from "@/lib/revalidate-content";
import { defaultHomepageHero } from "../homepage/schema";

/**
 * The two videos that play on the public site: the homepage hero and each
 * brand page's hero. Files are uploaded straight to S3 by the media pipeline;
 * these actions only record which URL is live. Removing a video unlinks it and
 * leaves the object in the bucket, so it can be pasted back.
 */

const videoUrl = z
  .string()
  .trim()
  .max(1000)
  .refine((v) => v === "" || /^(https:\/\/|\/)/.test(v), "Use an https:// video address.");

const HERO_KEYS = ["homepage.hero.published", "homepage.hero.draft"] as const;

export async function getHomeVideo(): Promise<string> {
  await requirePermission("homepage", "view");
  const row = await prisma.setting.findUnique({ where: { key: "homepage.hero.published" } });
  return (row?.value as { heroVideo?: string } | null)?.heroVideo ?? "";
}

/** Goes live immediately. Other unpublished homepage edits stay as drafts. */
export async function setHomeVideo(url: string) {
  const session = await requirePermission("homepage", "publish");
  const heroVideo = videoUrl.parse(url);

  for (const key of HERO_KEYS) {
    const row = await prisma.setting.findUnique({ where: { key } });
    // Never create a draft out of defaults: it would later overwrite live copy.
    if (!row && key === "homepage.hero.draft") continue;
    const value = { ...defaultHomepageHero, ...((row?.value as object) ?? {}), heroVideo };
    await prisma.setting.upsert({ where: { key }, create: { key, value }, update: { value } });
  }

  await logAudit({ action: "homepage.video", entity: "Setting", newValue: { heroVideo }, meta: { by: session.user.id } });
  revalidatePath("/");
  revalidatePath("/admin/preview");
}

export async function listBrandVideos() {
  await requirePermission("brands", "view");
  return prisma.brand.findMany({
    where: { deletedAt: null },
    select: { id: true, slug: true, name: true, heroVideo: true },
    orderBy: { name: "asc" },
  });
}

export async function setBrandVideo(brandId: string, url: string) {
  const session = await requirePermission("brands", "edit");
  const heroVideo = videoUrl.parse(url) || null;
  const brand = await prisma.brand.update({
    where: { id: z.string().min(1).parse(brandId) },
    data: { heroVideo },
    select: { slug: true },
  });
  await logAudit({ action: "brand.video", entity: "Brand", entityId: brandId, newValue: { heroVideo }, meta: { by: session.user.id } });
  revalidateBrand(brand.slug);
}

"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/rbac";
import { logAudit } from "@/lib/audit";
import { getWhyUs, WHY_US_KEY } from "@/lib/why-us";
import { whyUsSchema, type WhyUs } from "./why-us-schema";

export async function getWhyUsForEdit(): Promise<WhyUs> {
  await requirePermission("homepage", "view");
  return getWhyUs();
}

/** Goes live immediately. */
export async function saveWhyUs(input: WhyUs): Promise<{ ok: true } | { ok: false; message: string }> {
  const session = await requirePermission("homepage", "publish");
  const parsed = whyUsSchema.safeParse(input);
  // Returned, not thrown: production hides thrown messages from the browser.
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Please check the fields." };

  await prisma.setting.upsert({
    where: { key: WHY_US_KEY },
    create: { key: WHY_US_KEY, value: parsed.data },
    update: { value: parsed.data },
  });
  await logAudit({ action: "homepage.whyUs", entity: "Setting", newValue: parsed.data, meta: { by: session.user.id } });
  revalidatePath("/");
  revalidatePath("/admin/preview");
  return { ok: true };
}

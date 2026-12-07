import { cache } from "react";
import { prisma } from "@/lib/prisma";
import { defaultWhyUs, whyUsSchema, type WhyUs } from "@/app/admin/(dashboard)/content/homepage/why-us-schema";

export const WHY_US_KEY = "homepage.whyUs";

/** What was saved in admin; the built-in copy only if nothing valid has been. */
export const getWhyUs = cache(async (): Promise<WhyUs> => {
  try {
    const row = await prisma.setting.findUnique({ where: { key: WHY_US_KEY } });
    const parsed = whyUsSchema.safeParse(row?.value);
    return parsed.success ? parsed.data : defaultWhyUs;
  } catch {
    return defaultWhyUs;
  }
});

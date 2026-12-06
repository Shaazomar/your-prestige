import { cache } from "react";
import { prisma } from "@/lib/prisma";

const GA4_ID = /^G-[A-Z0-9]{6,}$/;

/**
 * The GA4 measurement ID to load, or null. Admin setting first, then the
 * `NEXT_PUBLIC_GA_ID` env var, so the owner can switch tracking on from the
 * admin without a redeploy. An invalid value is treated as "not set".
 */
export const getGa4Id = cache(async (): Promise<string | null> => {
  let stored: unknown = null;
  try {
    stored = (await prisma.setting.findUnique({ where: { key: "analytics.ga4Id" } }))?.value;
  } catch {
    // Database unreachable — fall through to the env var.
  }
  for (const v of [stored, process.env.NEXT_PUBLIC_GA_ID]) {
    const id = typeof v === "string" ? v.trim().toUpperCase() : "";
    if (GA4_ID.test(id)) return id;
  }
  return null;
});

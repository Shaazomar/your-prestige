import { NextResponse, type NextRequest } from "next/server";
import { BRAND_KEYS } from "@/lib/topup/adapters";
import { runTopup } from "@/lib/topup/run";
import type { BrandKey } from "@/lib/topup/types";

/**
 * Scheduled top-up (see vercel.json). Visits one brand per run, rotating by
 * day, opens a bounded number of pages and saves any new products as hidden
 * drafts for review. Safe to run as often as you like: when nothing is new it
 * only reads the brand's site map.
 *
 * Vercel calls this with `Authorization: Bearer $CRON_SECRET`; without that
 * secret set, the route refuses every request.
 */
export const maxDuration = 300;
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const asked = request.nextUrl.searchParams.get("brand") as BrandKey | null;
  const brand = asked && BRAND_KEYS.includes(asked) ? asked : BRAND_KEYS[Math.floor(Date.now() / 86_400_000) % BRAND_KEYS.length];

  try {
    const r = await runTopup({ brand, limit: 40, apply: true, budgetMs: 230_000 });
    console.log("topup", brand, { listed: r.listed, checked: r.checked, created: r.created, failed: r.failed, remaining: r.remaining });
    return NextResponse.json({
      brand, listed: r.listed, checked: r.checked, created: r.created, notProducts: r.notProducts, failed: r.failed, remaining: r.remaining,
      createdCodes: r.rows.filter((x) => x.outcome === "created").map((x) => x.product?.code),
    });
  } catch (err) {
    console.error("topup failed", brand, err);
    return NextResponse.json({ brand, error: err instanceof Error ? err.message : "failed" }, { status: 500 });
  }
}

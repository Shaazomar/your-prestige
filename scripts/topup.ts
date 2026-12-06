/**
 * Brand-site top-up.
 *
 *   npm run topup                                   # preview all brands, 10 pages each, writes nothing
 *   npm run topup -- --brand=artize --limit=50      # preview one brand
 *   npm run topup -- --brand=motto --limit=all --apply   # save new products as hidden drafts
 *
 * The preview also writes topup-review.csv in the project folder. New products
 * are saved unpublished and flagged for review, so nothing goes live until a
 * person approves it in the admin.
 */
import { loadEnvConfig } from "@next/env";
import { appendFileSync, writeFileSync } from "node:fs";

loadEnvConfig(process.cwd());

import { BRAND_KEYS } from "../src/lib/topup/adapters";
import { runTopup, type TopupRow } from "../src/lib/topup/run";
import type { BrandKey } from "../src/lib/topup/types";

async function main() {
  const args = process.argv.slice(2);
  const arg = (name: string) => args.find((a) => a.startsWith(`--${name}=`))?.split("=")[1];
  const apply = args.includes("--apply");
  const brandArg = arg("brand");
  const limitArg = arg("limit") ?? "10";
  const limit = limitArg === "all" ? Number.POSITIVE_INFINITY : Number(limitArg);
  const brands = brandArg ? ([brandArg] as BrandKey[]) : BRAND_KEYS;
  if (brands.some((b) => !BRAND_KEYS.includes(b)) || !(limit > 0)) throw new Error(`Usage: --brand=${BRAND_KEYS.join("|")} --limit=<n|all> [--apply]`);

  const all: TopupRow[] = [];
  for (const brand of brands) {
    const r = await runTopup({ brand, limit, apply });
    all.push(...r.rows);
    // Every draft this run made, so the whole run can be undone.
    if (r.createdIds.length) appendFileSync("topup-created.jsonl", JSON.stringify({ at: new Date().toISOString(), brand, ids: r.createdIds }) + "\n");
    console.log(
      `${brand.padEnd(7)} listed ${r.listed} | to check ${r.candidates} | opened ${r.checked} | ${apply ? "created" : "new"} ${apply ? r.created : r.rows.filter((x) => x.outcome === "new").length} | not products ${r.notProducts} | failed ${r.failed} | left ${r.remaining}`
    );
    r.rows.filter((x) => x.outcome === "failed").slice(0, 3).forEach((x) => console.log("   failed:", x.url, x.note));
  }

  const q = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const header = "brand,outcome,code,name,range,finish,mrp,suggested_category,note,url,image";
  const lines = all.filter((r) => r.outcome !== "skipped").map((r) => [r.brand, r.outcome, r.product?.code, r.product?.name, r.product?.range, r.product?.finish, r.product?.mrp, r.categorySlug, r.note, r.url, r.product?.imageUrl].map(q).join(","));
  writeFileSync("topup-review.csv", [header, ...lines].join("\n"));
  console.log(`\nWrote topup-review.csv (${lines.length} rows).${apply ? "" : " Preview only: nothing was saved."}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
}).finally(() => process.exit(0));

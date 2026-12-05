"use client";

import { SafeImage } from "@/components/ui/SafeImage";
import Link from "next/link";
import { PageHero } from "@/components/site/PageHero";
import { Container } from "@/components/ui/Container";
import { useCompare } from "@/hooks/useCompare";
import type { CatalogProduct } from "@/lib/catalog";
import { useProductsBySlug } from "@/hooks/useProductsBySlug";
import { X, Trash2, ArrowRight, Plus } from "lucide-react";

const known = (v?: string) => (v && v !== "Standard" && v !== "—" && v !== "-" ? v : "");

const SPECS: { label: string; value: (p: CatalogProduct) => string }[] = [
  { label: "Category", value: (p) => (p.category === "tiles" ? "Tiles" : "Bathware") },
  { label: "Collection", value: (p) => known(p.collection) },
  { label: "Surface finish", value: (p) => known(p.finish) },
  { label: "Thickness", value: (p) => known(p.thickness) },
  { label: "Sizes", value: (p) => p.sizes.map(known).filter(Boolean).join(", ") },
  { label: "Colour", value: (p) => known(p.color) },
  { label: "Texture", value: (p) => known(p.texture) },
  { label: "Suited to", value: (p) => p.applications.join(", ") },
  { label: "Code", value: (p) => known(p.sku) },
];

export default function ProductComparisonPage() {
  const { items, remove, clear } = useCompare();

  const { products: selectedProducts, loading } = useProductsBySlug(items);
  // Only rows at least one of these products actually has a value for.
  const rows = SPECS.filter((spec) => selectedProducts.some((p) => spec.value(p)));

  return (
    <main className="min-h-screen bg-surface">
      <PageHero
        eyebrow="Architectural Matrix"
        title="Side-by-side comparison"
        description="See your shortlisted products next to each other, then visit us to compare them in person."
      />

      <section className="py-16 md:py-24">
        <Container size="wide">
          {loading && selectedProducts.length === 0 ? (
            <p className="py-20 text-center text-slate-warm" role="status">Loading your selection…</p>
          ) : selectedProducts.length === 0 ? (
            <div className="py-20 text-center space-y-4">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-offwhite text-stone-300">
                <Plus className="h-8 w-8" />
              </div>
              <h3 className="text-2xl font-bold text-ink">No items selected for comparison</h3>
              <p className="text-sm text-slate-warm max-w-sm mx-auto">
                Browse our catalogue and use the compare button on any product card to compare up to 4 products side-by-side.
              </p>

              <Link
                href="/products"
                className="inline-flex items-center gap-2 rounded-xl bg-text px-6 py-3.5 text-xs font-bold uppercase tracking-wider text-surface hover:bg-accent hover:text-on-gold transition-colors shadow-soft"
              >
                Browse Catalog <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-slate-warm">
                  Comparing {selectedProducts.length} of 4 Products
                </span>
                <button
                  onClick={clear}
                  className="text-xs font-semibold text-stone-400 hover:text-red-600 transition-colors flex items-center gap-1"
                >
                  <Trash2 className="h-4 w-4" /> Clear All
                </button>
              </div>

              {/* Comparison Table */}
              <div className="overflow-x-auto rounded-2xl border border-stone-200 shadow-soft">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-stone-200 bg-offwhite">
                      <th className="p-4 w-56 text-xs font-bold uppercase text-slate-warm">
                        Product Specs
                      </th>
                      {selectedProducts.map((p) => (
                        <th key={p.slug} className="p-4 min-w-[240px] relative">
                          <button
                            onClick={() => remove(p.slug)}
                            className="absolute top-2 right-2 p-1 text-stone-400 hover:text-red-600 transition-colors"
                            aria-label={`Remove ${p.name}`}
                          >
                            <X className="h-4 w-4" />
                          </button>
                          <div className="relative h-40 w-full rounded-xl overflow-hidden mb-3 bg-stone-100">
                            <SafeImage src={p.lifestyleImage} alt={p.name} fill sizes="240px" className={p.category === "tiles" ? "object-cover" : "object-contain p-3"} lightSkeleton />
                          </div>
                          <span className="text-[10px] font-bold text-accent uppercase tracking-wider">
                            {p.brand}
                          </span>
                          <h4 className="text-base font-bold text-ink truncate">{p.name}</h4>
                          <p className="text-xs text-slate-warm truncate">{p.collection}</p>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-200 text-sm">
                    {rows.map((spec) => (
                      <tr key={spec.label}>
                        <td className="p-4 font-bold text-ink bg-offwhite/50">{spec.label}</td>
                        {selectedProducts.map((p) => (
                          <td key={p.slug} className="p-4 font-medium text-ink">
                            {spec.value(p) || "—"}
                          </td>
                        ))}
                      </tr>
                    ))}
                    <tr>
                      <td className="p-4 font-bold text-ink bg-offwhite/50">Actions</td>
                      {selectedProducts.map((p) => (
                        <td key={p.slug} className="p-4">
                          <Link
                            href={`/products/${p.category}/${p.slug}`}
                            className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-ink hover:text-accent transition-colors"
                          >
                            View Details <ArrowRight className="h-3.5 w-3.5" />
                          </Link>
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </Container>
      </section>
    </main>
  );
}

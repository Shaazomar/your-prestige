"use client";

import { useEffect, useState } from "react";
import { Check, X } from "lucide-react";
import { AField } from "@/components/admin/FormField";
import { findProductsForVideo } from "./showcase-actions";
import type { ShopProduct } from "@/lib/showcase-videos";

const MAX = 8;

/** Search the catalogue and tick the products a clip shows. */
export function ProductPicker({ selected, onChange }: { selected: ShopProduct[]; onChange: (products: ShopProduct[]) => void }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<ShopProduct[] | null>(null);

  useEffect(() => {
    const term = query.trim();
    if (term.length < 2) {
      setResults(null);
      return;
    }
    let stale = false;
    const t = window.setTimeout(() => {
      findProductsForVideo(term)
        .then((r) => !stale && setResults(r))
        .catch(() => !stale && setResults([]));
    }, 300);
    return () => {
      stale = true;
      window.clearTimeout(t);
    };
  }, [query]);

  const chosen = new Set(selected.map((p) => p.id));
  const toggle = (p: ShopProduct) =>
    onChange(chosen.has(p.id) ? selected.filter((x) => x.id !== p.id) : selected.length < MAX ? [...selected, p] : selected);

  return (
    <div className="space-y-2">
      <AField
        label={`Products in this video (optional, up to ${MAX})`}
        value={query}
        placeholder="Search by name, brand or code…"
        onChange={(e) => setQuery(e.target.value)}
        // Enter here searches; it must not submit the surrounding form.
        onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
      />

      {selected.length > 0 && (
        <ul className="flex flex-wrap gap-1.5">
          {selected.map((p) => (
            <li key={p.id}>
              <button type="button" onClick={() => toggle(p)} aria-label={`Remove ${p.name}`} className="flex max-w-56 items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs text-white/80 hover:text-white">
                <span className="truncate">{p.name}</span>
                <X className="h-3 w-3 shrink-0" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {results && (
        <ul className="max-h-60 space-y-1 overflow-y-auto rounded-xl border border-white/10 p-1.5">
          {results.length === 0 && <li className="p-2 text-xs text-white/40">Nothing matches.</li>}
          {results.map((p) => (
            <li key={p.id}>
              <button type="button" onClick={() => toggle(p)} aria-pressed={chosen.has(p.id)} className="flex w-full items-center gap-2.5 rounded-lg p-1.5 text-left hover:bg-white/5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.image} alt="" className="h-10 w-10 shrink-0 rounded-md bg-white object-contain" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-xs text-white/90">{p.name}</span>
                  <span className="block truncate text-[0.6875rem] text-white/40">{p.brand}</span>
                </span>
                {chosen.has(p.id) && <Check className="h-4 w-4 shrink-0 text-gold" />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

"use client";

import { useEffect, useState, useTransition } from "react";
import Image from "next/image";
import { toast } from "sonner";
import { Check, ExternalLink, Trash2 } from "lucide-react";
import { useAdminList } from "@/hooks/useAdminList";
import { AdminDataTable, type Column } from "@/components/admin/AdminDataTable";
import { getClassificationOptions } from "../classification/actions";
import { listNewProducts, publishNewProducts, removeNewProduct, setNewProductCategory, type NewProductRow } from "./actions";

type Options = { categories: { id: string; name: string }[]; brands: { id: string; name: string }[] };

export function NewProductsManager({ canEdit, canDelete }: { canEdit: boolean; canDelete: boolean }) {
  const [brandId, setBrandId] = useState("");
  // The brand filter rides along as a list parameter so paging and search keep working.
  const list = useAdminList<NewProductRow>((p) => listNewProducts({ ...p, brandId: brandId || undefined }), { pageSize: 24, initialSortBy: "createdAt" });
  const [options, setOptions] = useState<Options>({ categories: [], brands: [] });
  const [, startTransition] = useTransition();
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    getClassificationOptions().then(setOptions).catch(() => {});
  }, []);
  useEffect(() => {
    list.refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [brandId]);

  const ready = list.rows.filter((r) => r.categoryId && r.thumbUrl);

  async function publish(ids: string[]) {
    setBusy(true);
    try {
      const r = await publishNewProducts(ids);
      const skipped = r.noCategory + r.noImage;
      if (r.published) toast.success(`${r.published} product${r.published === 1 ? "" : "s"} published`);
      if (skipped) toast.error(`${skipped} not published: they need a category and a picture`);
      list.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not publish");
    } finally {
      setBusy(false);
    }
  }

  function remove(row: NewProductRow) {
    if (!window.confirm(`Remove "${row.name}"? It will not be fetched again.`)) return;
    startTransition(async () => {
      try {
        await removeNewProduct(row.id);
        toast.success("Removed");
        list.refresh();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Could not remove");
      }
    });
  }

  function setCategory(row: NewProductRow, categoryId: string) {
    if (!categoryId) return;
    startTransition(async () => {
      try {
        await setNewProductCategory(row.id, categoryId);
        list.refresh();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Could not save");
      }
    });
  }

  const columns: Column<NewProductRow>[] = [
    {
      key: "name",
      label: "Product",
      render: (row) => (
        <div className="flex items-center gap-3">
          {row.thumbUrl ? (
            <a href={row.thumbUrl} target="_blank" rel="noopener noreferrer" className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-white">
              <Image src={row.thumbUrl} alt="" fill sizes="56px" className="object-contain p-1" />
            </a>
          ) : (
            <div className="grid h-14 w-14 shrink-0 place-items-center rounded-lg bg-white/5 text-[10px] text-red-300/80">No image</div>
          )}
          <div className="min-w-0">
            <p className="truncate font-medium text-white">{row.name}</p>
            <p className="truncate text-xs text-white/35">
              {row.brandName ?? "No brand"} · {row.code ?? "no code"}
              {row.finish ? ` · ${row.finish}` : ""}
              {row.mrp ? ` · ₹${row.mrp.toLocaleString("en-IN")}` : ""}
            </p>
            {row.sourceUrl && (
              <a href={row.sourceUrl} target="_blank" rel="noopener noreferrer" className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-white/40 hover:text-gold">
                Original page <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
        </div>
      ),
    },
    {
      key: "category",
      label: "Category",
      render: (row) =>
        canEdit ? (
          <select
            value={row.categoryId ?? ""}
            onChange={(e) => setCategory(row, e.target.value)}
            className={`w-52 rounded-lg border bg-black/40 px-2 py-1.5 text-xs text-white outline-none focus:border-gold ${row.categoryId ? "border-white/10" : "border-amber-400/50"}`}
          >
            <option value="">Choose category…</option>
            {options.categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        ) : (
          <span className="text-xs text-white/50">{options.categories.find((c) => c.id === row.categoryId)?.name ?? "None"}</span>
        ),
    },
    {
      key: "actions",
      label: "",
      render: (row) => (
        <div className="flex items-center justify-end gap-2">
          {canEdit && (
            <button
              onClick={() => publish([row.id])}
              disabled={busy || !row.categoryId || !row.thumbUrl}
              title={!row.categoryId ? "Choose a category first" : !row.thumbUrl ? "Needs a picture" : "Publish"}
              className="inline-flex items-center gap-1.5 rounded-lg bg-gold px-3 py-1.5 text-xs font-semibold text-ivory transition-colors hover:bg-gold-deep disabled:cursor-not-allowed disabled:opacity-35"
            >
              <Check className="h-3.5 w-3.5" /> Publish
            </button>
          )}
          {canDelete && (
            <button onClick={() => remove(row)} aria-label={`Remove ${row.name}`} className="rounded-lg border border-white/10 p-2 text-white/50 transition-colors hover:border-red-400/60 hover:text-red-300">
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-white/8 bg-[#141413] p-4">
        <select
          value={brandId}
          onChange={(e) => setBrandId(e.target.value)}
          className="rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-xs text-white outline-none focus:border-gold"
          aria-label="Filter by brand"
        >
          <option value="">All brands</option>
          {options.brands.map((b) => (
            <option key={b.id} value={b.id}>{b.name}</option>
          ))}
        </select>
        <p className="flex-1 text-sm text-white/50">
          {list.total.toLocaleString("en-IN")} waiting for review
          {list.rows.length > 0 && ` · ${ready.length} of ${list.rows.length} on this page are ready (category and picture)`}
        </p>
        {canEdit && (
          <button
            onClick={() => publish(ready.map((r) => r.id))}
            disabled={busy || ready.length === 0}
            className="inline-flex items-center gap-2 rounded-xl bg-gold px-4 py-2 text-xs font-semibold text-ivory transition-colors hover:bg-gold-deep disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Check className="h-3.5 w-3.5" /> Publish the {ready.length} ready on this page
          </button>
        )}
      </div>

      <AdminDataTable
        columns={columns}
        rows={list.rows}
        total={list.total}
        page={list.page}
        pageSize={list.pageSize}
        onPageChange={list.setPage}
        search={list.search}
        onSearchChange={list.setSearch}
        sortBy={list.sortBy}
        sortDir={list.sortDir}
        onSort={list.toggleSort}
        loading={list.loading}
        initialLoad={list.initialLoad}
        error={list.error}
        getId={(row) => row.id}
        trash={false}
        onTrashToggle={() => {}}
        hideTrashToggle
        emptyMessage="Nothing new is waiting. The next fetch will add anything the brands have launched."
        searchPlaceholder="Search name or code…"
      />
    </div>
  );
}

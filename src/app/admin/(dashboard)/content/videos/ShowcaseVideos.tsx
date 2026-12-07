"use client";

import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, ShoppingBag, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { AField } from "@/components/admin/FormField";
import { VideoUploadField } from "@/components/admin/VideoUploadField";
import { ProductPicker } from "./ProductPicker";
import { addShowcaseVideo, listShowcaseVideos, moveShowcaseVideo, removeShowcaseVideo, setShowcaseVideoProducts } from "./showcase-actions";
import type { ShopProduct } from "@/lib/showcase-videos";

type Row = Awaited<ReturnType<typeof listShowcaseVideos>>[number];
type Permissions = { create: boolean; edit: boolean; delete: boolean };

const EMPTY = { title: "", url: "", products: [] as ShopProduct[] };
const errorText = (err: unknown) => (err instanceof Error ? err.message : "Something went wrong");
const iconButton = "rounded-lg border border-white/10 p-2 text-white/60 hover:text-white disabled:opacity-30";

export function ShowcaseVideos({ permissions }: { permissions: Permissions }) {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [draft, setDraft] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  // Remounts the upload field after a clip is added.
  const [version, setVersion] = useState(0);
  // The clip whose products are being changed.
  const [editing, setEditing] = useState<{ id: string; products: ShopProduct[] } | null>(null);

  const load = () => listShowcaseVideos().then(setRows).catch((err) => toast.error(errorText(err)));
  useEffect(() => {
    load();
  }, []);

  async function run(action: () => Promise<void>, done?: string) {
    setBusy(true);
    try {
      await action();
      await load();
      if (done) toast.success(done);
    } catch (err) {
      toast.error(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
      <h2 className="text-lg font-semibold text-white">Home page video showcase</h2>
      <p className="mb-4 mt-1 text-sm text-white/40">
        Upright (9:16) clips of products or the showroom. The section appears on the home page only while there is at least one.
      </p>

      <div className="grid gap-6 md:grid-cols-[1fr_1.4fr]">
        {permissions.create && (
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              run(async () => {
                await addShowcaseVideo({ title: draft.title, url: draft.url, productIds: draft.products.map((p) => p.id) });
                setDraft(EMPTY);
                setVersion((v) => v + 1);
              }, "Video added to the home page");
            }}
          >
            <VideoUploadField key={version} scope="homepage" ownerId="showcase" label="Video" value={draft.url || null} onChange={(url) => setDraft((d) => ({ ...d, url: url ?? "" }))} />
            <AField label="Title" value={draft.title} maxLength={80} required onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))} />
            <ProductPicker selected={draft.products} onChange={(products) => setDraft((d) => ({ ...d, products }))} />
            <button type="submit" disabled={busy || !draft.url} className="w-full rounded-xl bg-gold py-3 text-sm font-semibold text-black disabled:opacity-50">
              Add video
            </button>
          </form>
        )}

        <ul className="space-y-3">
          {rows === null && <li className="text-sm text-white/40">Loading…</li>}
          {rows?.length === 0 && <li className="text-sm text-white/40">No videos yet, so the section is hidden.</li>}
          {rows?.map((v, i) => (
            <li key={v.id} className="rounded-xl border border-white/10 p-3">
              <div className="flex items-center gap-3">
              <video src={`${v.url}#t=0.1`} preload="metadata" muted className="h-24 w-14 shrink-0 rounded-lg bg-black object-cover" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-white">{v.title}</p>
                <p className="truncate text-xs text-white/40">
                  {v.products.length ? v.products.map((p) => p.name).join(", ") : "No products linked"}
                </p>
                {!v.published && <p className="text-xs text-amber-300">Unpublished</p>}
              </div>
              {permissions.edit && (
                <>
                  <button
                    type="button"
                    className={iconButton}
                    disabled={busy}
                    aria-label={`Choose products for ${v.title}`}
                    aria-expanded={editing?.id === v.id}
                    onClick={() => setEditing((e) => (e?.id === v.id ? null : { id: v.id, products: v.products }))}
                  >
                    <ShoppingBag className="h-4 w-4" />
                  </button>
                  <button type="button" className={iconButton} disabled={busy || i === 0} aria-label={`Move ${v.title} earlier`} onClick={() => run(() => moveShowcaseVideo(v.id, -1))}>
                    <ArrowUp className="h-4 w-4" />
                  </button>
                  <button type="button" className={iconButton} disabled={busy || i === rows.length - 1} aria-label={`Move ${v.title} later`} onClick={() => run(() => moveShowcaseVideo(v.id, 1))}>
                    <ArrowDown className="h-4 w-4" />
                  </button>
                </>
              )}
              {permissions.delete && (
                <button
                  type="button"
                  className={iconButton}
                  disabled={busy}
                  aria-label={`Remove ${v.title}`}
                  onClick={() => window.confirm(`Remove “${v.title}” from the home page?`) && run(() => removeShowcaseVideo(v.id), "Video removed")}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
              </div>

              {editing?.id === v.id && (
                <div className="mt-3 space-y-3 border-t border-white/10 pt-3">
                  <ProductPicker selected={editing.products} onChange={(products) => setEditing({ id: v.id, products })} />
                  <button
                    type="button"
                    disabled={busy}
                    className="rounded-lg bg-gold px-4 py-2 text-xs font-semibold text-black disabled:opacity-50"
                    onClick={() =>
                      run(async () => {
                        await setShowcaseVideoProducts(v.id, editing.products.map((p) => p.id));
                        setEditing(null);
                      }, "Products saved")
                    }
                  >
                    Save products
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

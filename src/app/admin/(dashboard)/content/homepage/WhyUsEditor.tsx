"use client";

import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { AField, ATextArea, AToggle } from "@/components/admin/FormField";
import { ImageUploadField } from "@/components/admin/ImageUploadField";
import { getWhyUsForEdit, saveWhyUs } from "./why-us-actions";
import { MAX_PILLARS, MAX_STATS, type WhyUs } from "./why-us-schema";

const box = "rounded-xl border border-white/10 p-3";
const add = "flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-2 text-xs font-medium text-white/70 hover:border-gold hover:text-gold";
const remove = "flex items-center gap-1 text-xs text-white/40 hover:text-red-300";

export function WhyUsEditor({ canEdit }: { canEdit: boolean }) {
  const [data, setData] = useState<WhyUs | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getWhyUsForEdit().then(setData).catch(() => toast.error("Could not load the section."));
  }, []);

  if (!data) return <p className="text-sm text-white/40">Loading…</p>;

  const set = <K extends keyof WhyUs>(key: K, value: WhyUs[K]) => setData((d) => d && { ...d, [key]: value });
  const setStat = (i: number, patch: Partial<WhyUs["stats"][number]>) =>
    set("stats", data.stats.map((s, n) => (n === i ? { ...s, ...patch } : s)));
  const setPillar = (i: number, patch: Partial<WhyUs["pillars"][number]>) =>
    set("pillars", data.pillars.map((p, n) => (n === i ? { ...p, ...patch } : p)));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!data) return;
    setSaving(true);
    try {
      const r = await saveWhyUs(data);
      if (r.ok) toast.success("Saved. The home page shows it now.");
      else toast.error(r.message);
    } catch {
      toast.error("Save failed.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-5 rounded-2xl border border-white/8 bg-[#141413] p-6">
      <div>
        <h2 className="text-lg font-semibold text-white">“Why choose us” section</h2>
        <p className="mt-1 text-sm text-white/40">The numbers and reasons further down the home page. Saving puts changes live straight away.</p>
      </div>

      <fieldset disabled={!canEdit} className="space-y-5">
        <AToggle label="Show this section" checked={data.visible} onChange={(v) => set("visible", v)} />
        <div className="grid gap-4 md:grid-cols-3">
          <AField label="Small heading" value={data.eyebrow} maxLength={80} onChange={(e) => set("eyebrow", e.target.value)} />
          <AField label="Heading" value={data.title} maxLength={120} onChange={(e) => set("title", e.target.value)} />
          <AField label="Heading, italic ending" value={data.titleAccent} maxLength={60} onChange={(e) => set("titleAccent", e.target.value)} />
        </div>
        <ATextArea label="Introduction" value={data.intro} maxLength={300} onChange={(e) => set("intro", e.target.value)} />
        <div className="max-w-sm">
          <ImageUploadField scope="homepage" ownerId="why-us" label="Photo behind the large number" value={data.image || null} onChange={(url) => set("image", url ?? "")} />
        </div>

        <div className="space-y-3">
          <p className="text-sm font-medium text-white/70">Numbers (up to {MAX_STATS}; the first is shown large)</p>
          {data.stats.map((s, i) => (
            <div key={i} className={box}>
              <div className="grid gap-3 md:grid-cols-[7rem_5rem_1fr_1.4fr]">
                <AField label="Number" type="number" min={0} value={s.value} onChange={(e) => setStat(i, { value: Math.max(0, Math.floor(Number(e.target.value) || 0)) })} />
                <AField label="After it" value={s.suffix} maxLength={5} placeholder="+" onChange={(e) => setStat(i, { suffix: e.target.value })} />
                <AField label="Label" value={s.label} maxLength={60} onChange={(e) => setStat(i, { label: e.target.value })} />
                <AField label="Note" value={s.note} maxLength={80} onChange={(e) => setStat(i, { note: e.target.value })} />
              </div>
              <button type="button" className={`${remove} mt-2`} onClick={() => set("stats", data.stats.filter((_, n) => n !== i))}>
                <Trash2 className="h-3.5 w-3.5" /> Remove
              </button>
            </div>
          ))}
          {data.stats.length < MAX_STATS && (
            <button type="button" className={add} onClick={() => set("stats", [...data.stats, { value: 0, suffix: "+", label: "", note: "" }])}>
              <Plus className="h-3.5 w-3.5" /> Add a number
            </button>
          )}
        </div>

        <div className="space-y-3">
          <p className="text-sm font-medium text-white/70">Reasons (up to {MAX_PILLARS})</p>
          {data.pillars.map((p, i) => (
            <div key={i} className={`${box} space-y-3`}>
              <AField label={`Reason ${i + 1}`} value={p.title} maxLength={70} onChange={(e) => setPillar(i, { title: e.target.value })} />
              <ATextArea label="Description" value={p.description} maxLength={220} onChange={(e) => setPillar(i, { description: e.target.value })} />
              <button type="button" className={remove} onClick={() => set("pillars", data.pillars.filter((_, n) => n !== i))}>
                <Trash2 className="h-3.5 w-3.5" /> Remove
              </button>
            </div>
          ))}
          {data.pillars.length < MAX_PILLARS && (
            <button type="button" className={add} onClick={() => set("pillars", [...data.pillars, { title: "", description: "" }])}>
              <Plus className="h-3.5 w-3.5" /> Add a reason
            </button>
          )}
        </div>
      </fieldset>

      {canEdit && (
        <button type="submit" disabled={saving} className="w-full rounded-xl bg-gold py-3 text-sm font-semibold text-ivory transition-colors hover:bg-gold-deep disabled:opacity-60">
          {saving ? "Saving…" : "Save section"}
        </button>
      )}
    </form>
  );
}

"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ASelect } from "@/components/admin/FormField";
import { VideoUploadField } from "@/components/admin/VideoUploadField";
import { getHomeVideo, listBrandVideos, setBrandVideo, setHomeVideo } from "./site-video-actions";

type BrandVideo = Awaited<ReturnType<typeof listBrandVideos>>[number];

const errorText = (err: unknown) => (err instanceof Error ? err.message : "Something went wrong");

/** Save a new or removed video; removal is confirmed first. Returns whether it saved. */
async function persist(url: string | null, save: (url: string) => Promise<void>, where: string) {
  if (!url && !window.confirm(`Remove the video from ${where}?`)) return false;
  try {
    await save(url ?? "");
    toast.success(url ? `Video is now live on ${where}` : `Video removed from ${where}`);
    return true;
  } catch (err) {
    toast.error(errorText(err));
    return false;
  }
}

export function SiteVideos({
  home,
  brands,
}: {
  home: { canEdit: boolean } | null;
  brands: { canEdit: boolean } | null;
}) {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {home && <HomeVideoCard canEdit={home.canEdit} />}
      {brands && <BrandVideoCard canEdit={brands.canEdit} />}
    </div>
  );
}

function Card({ title, note, children }: { title: string; note: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
      <h2 className="text-lg font-semibold text-white">{title}</h2>
      <p className="mb-4 mt-1 text-sm text-white/40">{note}</p>
      {children}
    </section>
  );
}

/** The upload field when editable, otherwise a plain preview. */
function Field({ canEdit, ...props }: { canEdit: boolean } & React.ComponentProps<typeof VideoUploadField>) {
  if (canEdit) return <VideoUploadField {...props} />;
  return props.value ? (
    <video src={props.value} controls muted className="aspect-video w-full rounded-xl object-cover" />
  ) : (
    <p className="text-sm text-white/40">No video.</p>
  );
}

function HomeVideoCard({ canEdit }: { canEdit: boolean }) {
  const [url, setUrl] = useState<string | null>(null);
  // Remounts the field so it forgets a removal that was cancelled or failed.
  const [version, setVersion] = useState(0);

  useEffect(() => {
    getHomeVideo().then(setUrl).catch((err) => toast.error(errorText(err)));
  }, []);

  async function change(next: string | null) {
    if (await persist(next, setHomeVideo, "the home page")) setUrl(next ?? "");
    setVersion((v) => v + 1);
  }

  return (
    <Card title="Home page hero video" note="Plays at the top of the home page. Changes go live straight away.">
      {url === null ? (
        <p className="text-sm text-white/40">Loading…</p>
      ) : (
        <Field key={version} canEdit={canEdit} scope="homepage" ownerId="hero" label="Hero video" value={url || null} onChange={change} />
      )}
    </Card>
  );
}

function BrandVideoCard({ canEdit }: { canEdit: boolean }) {
  const [rows, setRows] = useState<BrandVideo[] | null>(null);
  const [selected, setSelected] = useState("");
  const [version, setVersion] = useState(0);

  useEffect(() => {
    listBrandVideos().then(setRows).catch((err) => toast.error(errorText(err)));
  }, []);

  const brand = rows?.find((b) => b.id === selected);
  const withVideo = rows?.filter((b) => b.heroVideo) ?? [];

  async function change(next: string | null) {
    if (!brand) return;
    if (await persist(next, (url) => setBrandVideo(brand.id, url), `the ${brand.name} page`)) {
      setRows((all) => all?.map((b) => (b.id === brand.id ? { ...b, heroVideo: next } : b)) ?? null);
    }
    setVersion((v) => v + 1);
  }

  return (
    <Card title="Brand page videos" note="Plays at the top of that brand’s page. Brands without one show their top products.">
      <ASelect label="Brand" value={selected} onChange={(e) => setSelected(e.target.value)} disabled={!rows}>
        <option value="">{rows ? "Choose a brand…" : "Loading…"}</option>
        {rows?.map((b) => (
          <option key={b.id} value={b.id}>
            {b.name}
            {b.heroVideo ? " (has video)" : ""}
          </option>
        ))}
      </ASelect>

      {brand && (
        <div className="mt-4">
          <Field
            key={`${brand.id}-${version}`}
            canEdit={canEdit}
            scope="brands"
            ownerId={brand.id}
            label={`${brand.name} video`}
            value={brand.heroVideo}
            onChange={change}
          />
          <a href={`/brands/${brand.slug}`} target="_blank" rel="noopener noreferrer" className="mt-3 inline-block text-sm text-gold hover:underline">
            View {brand.name} page
          </a>
        </div>
      )}

      {withVideo.length > 0 && (
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <span className="text-xs text-white/40">With video:</span>
          {withVideo.map((b) => (
            <button key={b.id} type="button" onClick={() => setSelected(b.id)} className="rounded-full bg-white/8 px-3 py-1 text-xs text-white/70 hover:text-white">
              {b.name}
            </button>
          ))}
        </div>
      )}
    </Card>
  );
}

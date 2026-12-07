"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, ChevronLeft, ChevronRight, Play, ShoppingBag, X } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { SafeImage } from "@/components/ui/SafeImage";
import { Reveal } from "@/components/motion/Reveal";
import type { ShopProduct, ShowcaseVideo } from "@/lib/showcase-videos";

const arrow = "grid h-11 w-11 place-items-center rounded-full border border-white/20 text-white transition-colors hover:bg-white/10";

export function VideoRail({ videos, instagram }: { videos: ShowcaseVideo[]; instagram: string | null }) {
  const rail = useRef<HTMLUListElement>(null);
  const [playing, setPlaying] = useState<string | null>(null);

  const scroll = (direction: -1 | 1) =>
    rail.current?.scrollBy({ left: direction * rail.current.clientWidth * 0.8, behavior: "smooth" });

  return (
    <section className="bg-night py-20 text-white lg:py-28" aria-labelledby="video-showcase-title">
      <Container size="wide">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-eyebrow mb-4 text-gold">In motion</p>
            <h2 id="video-showcase-title" className="text-h2">
              See it <span className="serif-accent">up close.</span>
            </h2>
          </div>
          <div className="flex items-center gap-2">
            {instagram && (
              <a href={instagram} target="_blank" rel="noopener noreferrer" className="mr-3 text-sm font-semibold text-white/80 hover:text-white">
                Follow us on Instagram
              </a>
            )}
            <button type="button" className={arrow} aria-label="Previous videos" onClick={() => scroll(-1)}>
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button type="button" className={arrow} aria-label="Next videos" onClick={() => scroll(1)}>
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
        </div>

        <Reveal direction="up">
          <ul ref={rail} className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 [scrollbar-width:none]">
            {videos.map((v) => (
              <li key={v.id} className="relative aspect-[9/16] w-[70%] shrink-0 snap-start overflow-hidden rounded-2xl bg-black sm:w-64">
                <Clip video={v} active={playing === v.id} onPlay={() => setPlaying(v.id)} />
              </li>
            ))}
          </ul>
        </Reveal>
      </Container>
    </section>
  );
}

/** Shows its first frame until tapped; only one clip plays at a time. */
function Clip({ video, active, onPlay }: { video: ShowcaseVideo; active: boolean; onPlay: () => void }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (!active) ref.current?.pause();
  }, [active]);

  return (
    <>
      <video
        ref={ref}
        src={video.poster ? video.url : `${video.url}#t=0.1`}
        poster={video.poster ?? undefined}
        preload={video.poster ? "none" : "metadata"}
        playsInline
        loop
        controls={active}
        aria-label={video.title}
        className="h-full w-full object-cover"
      />
      <h3 className="pointer-events-none absolute left-3 top-3 max-w-[calc(100%-1.5rem)] truncate rounded-full bg-black/60 px-3 py-1.5 text-xs font-medium">
        {video.title}
      </h3>
      {!active && (
        <button
          type="button"
          aria-label={`Play ${video.title}`}
          className="group absolute inset-0 grid place-items-center"
          onClick={() => {
            onPlay();
            ref.current?.play().catch(() => {});
          }}
        >
          <span className="grid h-14 w-14 place-items-center rounded-full border border-white/70 bg-black/40 transition-transform duration-300 group-hover:scale-110">
            <Play className="h-5 w-5 translate-x-px fill-white" />
          </span>
        </button>
      )}
      {video.products.length > 0 && <Shop products={video.products} raised={active} />}
    </>
  );
}

/**
 * The products shown in a clip. The button opens a sheet over the video, so
 * choosing one never means leaving it first; the clip keeps playing behind.
 */
function Shop({ products, raised }: { products: ShopProduct[]; raised: boolean }) {
  const [open, setOpen] = useState(false);
  const first = products[0];

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-expanded={false}
        // Sits above the player's own controls once a clip is playing.
        className={`absolute inset-x-3 flex items-center gap-2.5 rounded-xl bg-white p-2 text-left text-black shadow-lg ${raised ? "bottom-20" : "bottom-3"}`}
      >
        <span className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-white">
          <SafeImage src={first.image} alt="" fill sizes="40px" className="object-contain" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1 text-xs font-semibold">
            <ShoppingBag className="h-3.5 w-3.5" /> Shop {products.length === 1 ? "this product" : `${products.length} products`}
          </span>
          <span className="block truncate text-[0.6875rem] text-black/60">{first.name}</span>
        </span>
      </button>
    );
  }

  return (
    <div
      role="dialog"
      aria-label="Products in this video"
      data-lenis-prevent
      onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
      className="absolute inset-x-0 bottom-0 z-10 flex max-h-[75%] flex-col rounded-t-2xl bg-white text-black shadow-lg"
    >
      <div className="flex items-center justify-between px-3 py-2.5">
        <p className="text-xs font-semibold">In this video</p>
        <button type="button" autoFocus aria-label="Close products" onClick={() => setOpen(false)} className="grid h-7 w-7 place-items-center rounded-full hover:bg-black/5">
          <X className="h-4 w-4" />
        </button>
      </div>
      <ul className="space-y-1 overflow-y-auto overscroll-contain px-2 pb-2">
        {products.map((p) => (
          <li key={p.id}>
            <Link href={p.href} className="flex items-center gap-2.5 rounded-xl p-1.5 hover:bg-black/5">
              <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-white ring-1 ring-black/10">
                <SafeImage src={p.image} alt="" fill sizes="48px" className="object-contain" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="line-clamp-2 text-xs font-medium leading-snug">{p.name}</span>
                <span className="block truncate text-[0.6875rem] text-black/50">{p.brand}</span>
              </span>
              <ArrowUpRight className="h-4 w-4 shrink-0 text-black/40" aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

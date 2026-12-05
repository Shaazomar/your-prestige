"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, ChevronLeft, ChevronRight, Play } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { Reveal } from "@/components/motion/Reveal";
import type { ShowcaseVideo } from "@/lib/showcase-videos";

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
      {video.productPath && (
        <Link
          href={video.productPath}
          // Sits above the player's own controls once a clip is playing.
          className={`absolute left-3 inline-flex items-center gap-1.5 rounded-full bg-gold px-4 py-2 text-xs font-semibold text-on-gold ${active ? "bottom-20" : "bottom-3"}`}
        >
          View product <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      )}
    </>
  );
}

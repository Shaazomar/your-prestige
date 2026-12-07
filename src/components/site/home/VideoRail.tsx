"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { ArrowRight, ArrowUpRight, ChevronLeft, ChevronRight, MessageCircle, Pause, Play, ShoppingBag, Volume2, VolumeX, X } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { SafeImage } from "@/components/ui/SafeImage";
import { Reveal } from "@/components/motion/Reveal";
import { cn } from "@/lib/utils";
import { VideoEnquiry } from "./VideoEnquiry";
import type { ShopProduct, ShowcaseVideo } from "@/lib/showcase-videos";

const arrow = "grid h-11 w-11 place-items-center rounded-full border border-white/20 text-white transition-colors hover:bg-white/10";

/**
 * Upright clips. One or two are staged beside their products, so a short list
 * never leaves half the band empty; three or more become a swipeable rail that
 * ends in an invitation card.
 */
export function VideoRail({ videos, instagram, whatsapp }: { videos: ShowcaseVideo[]; instagram: string | null; whatsapp: string }) {
  const section = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const staged = videos.length <= 2;

  const [activeId, setActiveId] = useState(videos[0]?.id ?? "");
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true);
  const [inView, setInView] = useState(false);
  const [asking, setAsking] = useState<ShowcaseVideo | null>(null);
  // A visitor's pause sticks: scrolling back must not restart the clip.
  const paused = useRef(false);

  useEffect(() => {
    const el = section.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.35 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Plays silently while the section is on screen, never for reduced motion.
  useEffect(() => {
    if (!inView) setPlaying(false);
    else if (!reduced && !paused.current) setPlaying(true);
  }, [inView, reduced]);

  const toggle = useCallback(
    (id: string) => {
      const next = id !== activeId || !playing;
      paused.current = !next;
      setActiveId(id);
      setPlaying(next);
    },
    [activeId, playing]
  );

  // The clip waits while its enquiry form is open.
  const ask = useCallback((v: ShowcaseVideo) => {
    setActiveId(v.id);
    setPlaying(false);
    setAsking(v);
  }, []);

  const clip = (v: ShowcaseVideo) => (
    <Clip
      video={v}
      playing={playing && activeId === v.id}
      muted={muted}
      onToggle={() => toggle(v.id)}
      onMute={() => setMuted((m) => !m)}
      onEnquire={() => ask(v)}
    />
  );

  return (
    <section ref={section} className="relative overflow-hidden bg-night py-16 text-white md:py-20 lg:py-28" aria-labelledby="video-showcase-title">
      <Backdrop />
      <Container size="wide" className="relative">
        {staged ? (
          <Staged videos={videos} activeId={activeId} instagram={instagram} clip={clip} onEnquire={ask} />
        ) : (
          <Rail videos={videos} instagram={instagram} clip={clip} />
        )}
      </Container>
      {asking && (
        <VideoEnquiry
          video={asking}
          whatsapp={whatsapp}
          onClose={() => {
            setAsking(null);
            if (!paused.current && !reduced) setPlaying(true);
          }}
        />
      )}
    </section>
  );
}

/** Slow gold light and a drifting line of type behind the clips. */
function Backdrop() {
  const line = Array.from({ length: 4 }, (_, i) => (
    <span key={i} className="flex shrink-0 items-center gap-10 pr-10">
      See it up close <span className="h-3 w-3 rounded-full bg-current" /> In motion <span className="h-3 w-3 rounded-full bg-current" />
    </span>
  ));
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute -right-32 -top-32 h-[32rem] w-[32rem] animate-pulse rounded-full bg-gold/10 blur-[120px] [animation-duration:7s]" />
      <div className="absolute -bottom-40 -left-32 h-[28rem] w-[28rem] animate-pulse rounded-full bg-gold/[0.07] blur-[110px] [animation-delay:2s] [animation-duration:9s]" />
      <div className="absolute bottom-2 left-0 flex w-max animate-marquee whitespace-nowrap text-[clamp(3.5rem,9vw,8rem)] font-semibold uppercase leading-none tracking-tight text-white/[0.035]">
        {line}
      </div>
    </div>
  );
}

function Heading() {
  return (
    <>
      <p className="text-eyebrow mb-4 text-gold">In motion</p>
      <h2 id="video-showcase-title" className="text-h2">
        See it <span className="serif-accent">up close.</span>
      </h2>
    </>
  );
}

function Invitations({ instagram }: { instagram: string | null }) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Link href="/book-visit" className="inline-flex h-11 items-center gap-2 rounded-full bg-white px-6 text-sm font-semibold text-black transition-colors hover:bg-gold">
        Book a showroom visit <ArrowRight className="h-4 w-4" />
      </Link>
      {instagram && (
        <a href={instagram} target="_blank" rel="noopener noreferrer" className="inline-flex h-11 items-center gap-1.5 rounded-full border border-white/20 px-5 text-sm font-semibold text-white/85 transition-colors hover:bg-white/10">
          Instagram <ArrowUpRight className="h-4 w-4" />
        </a>
      )}
    </div>
  );
}

/** One or two clips: words and products on one side, the player on the other. */
function Staged({
  videos,
  activeId,
  instagram,
  clip,
  onEnquire,
}: {
  videos: ShowcaseVideo[];
  activeId: string;
  instagram: string | null;
  clip: (v: ShowcaseVideo) => React.ReactNode;
  onEnquire: (v: ShowcaseVideo) => void;
}) {
  const active = videos.find((v) => v.id === activeId) ?? videos[0];
  const two = videos.length === 2;

  return (
    <div className="grid items-center gap-x-16 gap-y-10 lg:grid-cols-[minmax(0,1fr)_auto]">
      <Reveal className="min-w-0">
        <Heading />
        <p className="mt-5 max-w-md text-[0.9375rem] leading-relaxed text-white/60">
          Finishes, water flow and scale are hard to judge from a photograph. Watch them here, then come and try them for yourself.
        </p>

        {active.products.length > 0 && (
          <div className="mt-8 hidden max-w-lg lg:block">
            <p className="mb-3 text-[0.6875rem] font-semibold uppercase tracking-[0.2em] text-white/40">In this video</p>
            <ul data-lenis-prevent className="max-h-72 space-y-2 overflow-y-auto overscroll-contain pr-1">
              {active.products.map((p) => (
                <li key={p.id}>
                  <Link href={p.href} className="group flex items-center gap-4 rounded-2xl bg-white/5 p-2.5 ring-1 ring-white/10 transition-colors hover:bg-white/10">
                    <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-white">
                      <SafeImage src={p.image} alt="" fill sizes="56px" className="object-contain p-1" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{p.name}</span>
                      <span className="block truncate text-xs text-white/45">{p.brand}</span>
                    </span>
                    <ArrowUpRight className="mr-1 h-4 w-4 shrink-0 text-white/40 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-gold" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="mt-8 hidden flex-wrap items-center gap-3 lg:flex">
          <button type="button" onClick={() => onEnquire(active)} className="inline-flex h-11 items-center gap-2 rounded-full bg-gold px-6 text-sm font-semibold text-on-gold transition-opacity hover:opacity-90">
            <MessageCircle className="h-4 w-4" /> Enquire about this video
          </button>
          <Invitations instagram={instagram} />
        </div>
      </Reveal>

      <Reveal delay={0.1} className="min-w-0">
        <ul
          className={cn(
            "flex",
            // Two clips swipe on a phone rather than shrinking side by side.
            two
              ? "snap-x snap-mandatory gap-4 overflow-x-auto pb-8 [scrollbar-width:none] sm:justify-center sm:gap-5"
              : "mx-auto w-full max-w-[21rem] justify-center lg:mr-8 lg:w-[22rem] lg:max-w-none"
          )}
        >
          {videos.map((v, i) => (
            <li key={v.id} className={cn("relative aspect-[9/16] min-w-0", two ? cn("w-[76%] shrink-0 snap-center sm:w-72", i === 1 && "sm:translate-y-6") : "w-full")}>
              {/* A tilted gold frame sets a lone clip off from the band. */}
              {!two && <span aria-hidden="true" className="absolute inset-0 rotate-[4deg] rounded-[2rem] border border-gold/30" />}
              <div
                className={cn(
                  "relative h-full overflow-hidden rounded-[1.75rem] bg-black shadow-2xl ring-1 ring-white/10",
                  // Its products are already listed alongside on wide screens.
                  v.id === active.id && "lg:[&_[data-shop]]:hidden lg:[&_[data-shop]~button]:hidden"
                )}
              >
                {clip(v)}
              </div>
            </li>
          ))}
        </ul>
      </Reveal>

      <div className="lg:hidden">
        <Invitations instagram={instagram} />
      </div>
    </div>
  );
}

/** Three or more clips: a swipeable row that ends in an invitation. */
function Rail({ videos, instagram, clip }: { videos: ShowcaseVideo[]; instagram: string | null; clip: (v: ShowcaseVideo) => React.ReactNode }) {
  const rail = useRef<HTMLUListElement>(null);
  const scroll = (direction: -1 | 1) =>
    rail.current?.scrollBy({ left: direction * rail.current.clientWidth * 0.8, behavior: "smooth" });
  const card = "relative aspect-[9/16] w-[72%] shrink-0 snap-center overflow-hidden rounded-[1.5rem] ring-1 ring-white/10 sm:w-64 sm:snap-start xl:w-72";

  return (
    <>
      <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
        <div>
          <Heading />
        </div>
        <div className="hidden items-center gap-2 sm:flex">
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
            <li key={v.id} className={cn(card, "bg-black")}>
              {clip(v)}
            </li>
          ))}
          <li className={cn(card, "flex flex-col justify-end gap-5 bg-white/5 p-6")}>
            <p className="text-2xl font-medium leading-snug tracking-tight">
              Better in person. <span className="serif-accent text-white/60">Come and touch it.</span>
            </p>
            <Invitations instagram={instagram} />
          </li>
        </ul>
      </Reveal>
    </>
  );
}

const control = "grid h-9 w-9 place-items-center rounded-full bg-black/55 backdrop-blur transition-colors hover:bg-black/75";

/** Tap to play or pause; sound is off until asked for; the bar shows progress. */
function Clip({
  video,
  playing,
  muted,
  onToggle,
  onMute,
  onEnquire,
}: {
  video: ShowcaseVideo;
  playing: boolean;
  muted: boolean;
  onToggle: () => void;
  onMute: () => void;
  onEnquire: () => void;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const bar = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.muted = muted;
    if (playing) el.play().catch(() => {});
    else el.pause();
  }, [playing, muted]);

  return (
    <>
      <video
        ref={ref}
        src={video.poster ? video.url : `${video.url}#t=0.1`}
        poster={video.poster ?? undefined}
        preload={video.poster ? "none" : "metadata"}
        muted
        playsInline
        loop
        aria-label={video.title}
        onTimeUpdate={(e) => {
          const el = e.currentTarget;
          if (bar.current && el.duration) bar.current.style.transform = `scaleX(${el.currentTime / el.duration})`;
        }}
        className="h-full w-full object-cover"
      />
      <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-black/60 to-transparent" />

      <button type="button" aria-label={playing ? `Pause ${video.title}` : `Play ${video.title}`} className="group absolute inset-0 grid place-items-center" onClick={onToggle}>
        <span
          className={cn(
            "grid h-16 w-16 place-items-center rounded-full border border-white/70 bg-black/40 backdrop-blur transition-all duration-300 group-hover:scale-110",
            playing && "scale-90 opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100"
          )}
        >
          {playing ? <Pause className="h-6 w-6 fill-white" /> : <Play className="h-6 w-6 translate-x-0.5 fill-white" />}
        </span>
      </button>

      <span aria-hidden="true" className="pointer-events-none absolute inset-x-4 top-3 h-0.5 overflow-hidden rounded-full bg-white/25">
        <span ref={bar} className="block h-full origin-left scale-x-0 bg-gold" />
      </span>
      <div className="pointer-events-none absolute inset-x-3 top-6 flex items-center justify-between gap-2">
        <h3 className="min-w-0 truncate text-sm font-semibold drop-shadow">{video.title}</h3>
        <button type="button" onClick={onMute} aria-label={muted ? "Turn sound on" : "Turn sound off"} className={cn(control, "pointer-events-auto shrink-0")}>
          {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
        </button>
      </div>

      <div className="pointer-events-none absolute inset-x-2.5 bottom-2.5 flex items-stretch gap-2">
        {video.products.length > 0 && <Shop products={video.products} />}
        <button
          type="button"
          onClick={onEnquire}
          aria-label={`Enquire about ${video.title}`}
          className="pointer-events-auto flex min-h-14 min-w-16 flex-col items-center justify-center gap-1 rounded-2xl bg-gold px-3 text-[0.6875rem] font-semibold text-on-gold shadow-lg [&:only-child]:flex-1 [&:only-child]:flex-row [&:only-child]:gap-2 [&:only-child]:text-xs"
        >
          <MessageCircle className="h-4 w-4" /> Enquire
        </button>
      </div>
    </>
  );
}

/**
 * The products shown in a clip. The button opens a sheet over the video, so
 * choosing one never means leaving it first; the clip keeps playing behind.
 * Beside a staged clip on wide screens the products are already listed, so the
 * button is left to narrower layouts there.
 */
function Shop({ products }: { products: ShopProduct[] }) {
  const [open, setOpen] = useState(false);
  const first = products[0];

  if (!open) {
    return (
      <button
        type="button"
        data-shop
        onClick={() => setOpen(true)}
        aria-expanded={false}
        className="pointer-events-auto flex min-w-0 flex-1 items-center gap-2.5 rounded-2xl bg-white p-2 text-left text-black shadow-lg"
      >
        <span className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-white">
          <SafeImage src={first.image} alt="" fill sizes="40px" className="object-contain" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1 text-xs font-semibold">
            <ShoppingBag className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">Shop {products.length === 1 ? "this product" : `${products.length} products`}</span>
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
      // Covers the bar it sits in, back out to the clip's edges.
      className="pointer-events-auto absolute -inset-x-2.5 -bottom-2.5 z-10 flex max-h-[24rem] animate-rise flex-col rounded-t-2xl bg-white text-black shadow-lg"
    >
      <div className="flex items-center justify-between px-3 py-2.5">
        <p className="text-xs font-semibold">In this video</p>
        <button type="button" autoFocus aria-label="Close products" onClick={() => setOpen(false)} className="grid h-8 w-8 place-items-center rounded-full hover:bg-black/5">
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

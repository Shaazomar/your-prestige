"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, ArrowUpRight, MapPin } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { SafeImage } from "@/components/ui/SafeImage";
import type { HomepageHeroInput } from "@/app/admin/(dashboard)/content/homepage/schema";
import { StageMedia } from "./hero/StageMedia";
import { approxCount } from "@/lib/format-count";

export interface HeroShortcut {
  name: string;
  href: string;
  count: number;
  image: string | null;
  /** Texture photography (tiles) fills its thumbnail; cut-outs are contained. */
  cover: boolean;
}

const EASE = [0.16, 1, 0.3, 1] as const;

/**
 * Homepage opener: the CMS video (or poster) as a full-width stage with the
 * headline set over it, and a row of live category shortcuts overlapping its
 * lower edge — the storefront's front window and its aisles in one view.
 */
export function Hero({
  data,
  shortcuts = [],
  totalProducts = 0,
}: {
  data: HomepageHeroInput;
  shortcuts?: HeroShortcut[];
  totalProducts?: number;
}) {
  const reduced = useReducedMotion();
  const eyebrow = data?.eyebrow || "CRAFTING SURFACES";
  const heading = data?.heading || "Surfaces that Inspire Spaces";
  const subheading =
    data?.subheading ||
    "Premium tiles crafted with precision, inspired by nature, designed for timeless spaces.";
  const heroImage =
    data?.heroImage ||
    "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?q=80&w=1600&auto=format&fit=crop";

  const primaryLabel = data?.primaryCtaLabel || "Explore Collections";
  const primaryHref = data?.primaryCtaHref || "/products";
  const secondaryLabel = data?.secondaryCtaLabel || "Download Catalogue";
  const secondaryHref = data?.secondaryCtaHref || "/catalogue";

  const rise = (delay: number) =>
    reduced
      ? {}
      : { initial: { opacity: 0, y: 18 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.9, ease: EASE, delay } };

  return (
    <section className="relative bg-surface pb-16 pt-[5.5rem] lg:pb-20 lg:pt-[8.25rem]">
      <Container size="wide" className="max-sm:px-3">
        {/* Stage */}
        <div className="relative isolate flex min-h-[34rem] overflow-hidden rounded-[1.5rem] bg-night sm:rounded-[2rem] lg:h-[min(76vh,46rem)]">
          <StageMedia posterImage={heroImage} videoSrc={data?.heroVideo} />
          {/* Legibility scrim: functional, not decorative — darkens only where the copy sits. */}
          <div aria-hidden className="absolute inset-0 bg-[linear-gradient(90deg,rgb(0_0_0/0.62)_0%,rgb(0_0_0/0.28)_45%,transparent_75%)]" />
          <div aria-hidden className="absolute inset-x-0 bottom-0 h-2/3 bg-[linear-gradient(0deg,rgb(0_0_0/0.55),transparent)]" />
          {/* On narrow screens the copy spans the full width, so the whole stage needs a base tint. */}
          <div aria-hidden className="absolute inset-0 bg-black/30 lg:hidden" />

          <div className="relative z-10 flex w-full flex-col justify-end p-6 pb-24 sm:p-10 sm:pb-28 lg:p-14 lg:pb-32">
            <motion.p {...rise(0)} className="flex items-center gap-3 text-[0.6875rem] font-semibold uppercase tracking-[0.28em] text-white/75">
              <span className="h-px w-8 bg-gold" />
              {eyebrow}
            </motion.p>

            <motion.h1
              {...rise(0.08)}
              className="mt-5 max-w-4xl whitespace-pre-line text-hero text-white"
            >
              {heading}
            </motion.h1>

            <motion.p {...rise(0.18)} className="mt-5 max-w-xl text-base leading-relaxed text-white/75 sm:text-lg">
              {subheading}
            </motion.p>

            <motion.div {...rise(0.26)} className="mt-8 flex flex-wrap items-center gap-3">
              {primaryLabel && primaryHref && (
                <Link
                  href={primaryHref}
                  className="arrow-slide inline-flex h-12 items-center gap-2 rounded-full bg-gold px-7 text-sm font-semibold text-on-gold transition-colors hover:bg-white"
                >
                  {primaryLabel}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              )}
              {secondaryLabel && secondaryHref && (
                <Link
                  href={secondaryHref}
                  className="inline-flex h-12 items-center gap-2 rounded-full border border-white/35 px-6 text-sm font-semibold text-white transition-colors hover:border-white hover:bg-white hover:text-on-gold"
                >
                  {secondaryLabel}
                  <ArrowUpRight className="h-4 w-4" />
                </Link>
              )}
            </motion.div>
          </div>

          {/* Showroom card — solid, not frosted: sits on moving video, so it must stay legible. */}
          <motion.div {...rise(0.4)} className="absolute right-6 top-6 z-10 hidden lg:right-10 lg:top-10 lg:block">
            <Link
              href="/showrooms"
              className="group flex w-80 items-center gap-4 rounded-2xl bg-surface p-3 pr-5 shadow-lift transition-transform duration-500 hover:-translate-y-0.5"
            >
              <span className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl">
                <SafeImage src="/showrooms/showroom-04.webp" alt="" fill sizes="64px" className="object-cover" />
              </span>
              <span className="min-w-0">
                <span className="flex items-center gap-1 text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-gold-ink">
                  <MapPin className="h-3 w-3" /> Visit us
                </span>
                <span className="mt-0.5 block text-[0.9375rem] font-semibold leading-snug text-text">
                  Mangaluru · Puttur · Moodbidri
                </span>
              </span>
              <ArrowUpRight className="ml-auto h-4 w-4 shrink-0 text-faint transition-colors group-hover:text-text" />
            </Link>
          </motion.div>
        </div>

        {/* Category shortcuts — overlap the stage's lower edge */}
        {shortcuts.length > 0 && (
          <motion.nav
            aria-label="Shop by category"
            {...(reduced ? {} : { initial: { opacity: 0, y: 24 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.9, ease: EASE, delay: 0.35 } })}
            className="relative z-20 -mt-16 px-3 sm:px-6 lg:px-10"
          >
            <ul className="flex gap-2 overflow-x-auto rounded-[1.25rem] bg-surface p-2 shadow-lift ring-1 ring-line [scrollbar-width:none] sm:gap-1 lg:grid lg:grid-cols-7 [&::-webkit-scrollbar]:hidden">
              {shortcuts.slice(0, 6).map((s) => (
                <li key={s.href} className="shrink-0">
                  <Link
                    href={s.href}
                    className="group flex h-full w-44 items-center gap-3 rounded-xl p-2 transition-colors hover:bg-secondary lg:w-auto"
                  >
                    <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-white ring-1 ring-line">
                      {s.image && (
                        <SafeImage
                          src={s.image}
                          alt=""
                          fill
                          sizes="56px"
                          className={s.cover ? "object-cover" : "object-contain p-1.5 transition-transform duration-500 group-hover:scale-110"}
                          lightSkeleton
                        />
                      )}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-[0.875rem] font-semibold text-text">{s.name}</span>
                      <span className="tabular block text-[0.75rem] text-faint">{approxCount(s.count)} products</span>
                    </span>
                  </Link>
                </li>
              ))}
              <li className="shrink-0">
                <Link
                  href="/products"
                  className="group flex h-full w-44 flex-col justify-center rounded-xl bg-text px-4 py-3 text-surface transition-colors hover:bg-graphite lg:w-auto"
                >
                  <span className="text-[0.75rem] text-surface/60">Browse all</span>
                  <span className="mt-0.5 flex items-center gap-1.5 text-[0.9375rem] font-semibold">
                    {totalProducts > 0 ? `${approxCount(totalProducts)} products` : "All products"}
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </Link>
              </li>
            </ul>
          </motion.nav>
        )}
      </Container>
    </section>
  );
}

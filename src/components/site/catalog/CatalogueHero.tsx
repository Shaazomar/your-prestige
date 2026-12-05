"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Container } from "@/components/ui/Container";
import { TilePattern } from "./TilePattern";

interface CatalogueHeroProps {
  eyebrow?: string;
  title?: string;
  description?: string;
  /** Optional uploaded showcase video; the tile pattern shows without one. */
  heroVideo?: string;
  heroPoster?: string;
  /** Set when a breadcrumb row above already clears the fixed header. */
  compactTop?: boolean;
}

export function CatalogueHero({
  eyebrow = "THE CATALOGUE",
  title = "An archive worth\nexploring.",
  description = "Filter by room, brand or finish — then step into the showroom to see every piece at full scale.",
  heroVideo,
  heroPoster,
  compactTop = false,
}: CatalogueHeroProps) {
  const [videoFailed, setVideoFailed] = useState(false);
  const showVideo = !!heroVideo && !videoFailed;
  // Split title lines if multiline or formatted
  const titleLines = title.split("\n");

  return (
    /*
      Vertical budget matters here in a way it doesn't on an editorial page:
      this hero sits on top of every product listing (/products, /tiles,
      /bathware, every brand and category page). At its previous proportions
      — pt-36 + a 520px media panel + pb-16 — it filled the entire first
      screen at 1440x900 and at 390x844, so a visitor landing on the shop
      saw no product, and not even the search/filter bar, until they
      scrolled: measured first-card offsets were 955px (laptop) and 981px
      (mobile) against viewports of 900 and 844.

      The opener is kept — it is the page's identity and its h1 — but tuned
      to a band rather than a full screen, so the toolbar and the first row
      of products are reachable immediately.
    */
    <section className={`relative overflow-hidden bg-surface pb-8 lg:pb-10 ${compactTop ? "pt-4 lg:pt-6" : "pt-24 lg:pt-28"}`}>
      <Container size="wide">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-center">
          {/* Left Editorial Copy */}
          <div className="lg:col-span-7 space-y-6 z-10">
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="inline-flex items-center gap-2.5"
            >
              <span className="text-xs font-bold uppercase tracking-[0.25em] text-stone-500">
                {eyebrow}
              </span>
              <span className="h-[2px] w-8 bg-accent" />
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, filter: "blur(10px)", y: 20 }}
              animate={{ opacity: 1, filter: "blur(0px)", y: 0 }}
              transition={{ duration: 0.8, delay: 0.1 }}
              className="text-4xl sm:text-5xl lg:text-[4.25rem] leading-[1.08] font-semibold tracking-tight text-ink"
            >
              {titleLines[0]}
              {titleLines[1] && (
                <>
                  <br />
                  <span className="italic font-normal text-slate-warm">{titleLines[1]}</span>
                </>
              )}
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.25 }}
              className="max-w-xl text-base sm:text-lg leading-relaxed text-slate-warm"
            >
              {description}
            </motion.p>
          </div>

          {/* Hidden on phones so products stay near the top of the screen. */}
          <div className="hidden sm:block lg:col-span-5">
            {showVideo ? (
              <video
                src={heroVideo}
                poster={heroPoster}
                autoPlay
                muted
                loop
                playsInline
                preload="metadata"
                aria-hidden="true"
                onError={() => setVideoFailed(true)}
                className="aspect-video w-full rounded-3xl object-cover"
              />
            ) : (
              <TilePattern />
            )}
          </div>
        </div>
      </Container>
    </section>
  );
}

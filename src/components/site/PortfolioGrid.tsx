"use client";

import { useState, useMemo } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Search, RotateCcw, MapPin, Calendar } from "lucide-react";
import { SafeImage } from "@/components/ui/SafeImage";
import type { PortfolioProject } from "@/lib/projects";
import { Container } from "@/components/ui/Container";
import { cn } from "@/lib/utils";

export function PortfolioGrid({ projects }: { projects: PortfolioProject[] }) {
  // Only the types that have a project, so no filter leads to an empty page.
  const filters = ["All", ...new Set(projects.map((p) => p.type))];
  const [active, setActive] = useState("All");
  const [search, setSearch] = useState("");

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return projects.filter((p) => {
      if (active !== "All" && p.type !== active) return false;
      if (q) {
        const haystack = [p.title, p.type, p.location, p.description].filter(Boolean).join(" ").toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [projects, active, search]);

  return (
    <section className="bg-surface pb-28">
      {/* Floating Filter & Search Control Panel */}
      <div className="relative z-20 mx-auto max-w-[110rem] px-4 sm:px-6 lg:px-10 -mt-2 mb-12">
        <div className="rounded-3xl border border-stone-200/80 bg-surface p-4 sm:p-5 shadow-[0_8px_30px_rgba(0,0,0,0.06)] space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative min-w-[220px] flex-1">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search projects by name, location, type…"
                className="w-full rounded-full border border-stone-200 bg-stone-50/70 py-2.5 pl-11 pr-4 text-xs font-medium outline-none transition-all focus:border-gold focus:bg-surface"
              />
            </div>
            {(search || active !== "All") && (
              <button
                onClick={() => {
                  setSearch("");
                  setActive("All");
                }}
                className="flex items-center gap-1.5 text-xs font-bold text-stone-500 hover:text-ink transition-colors"
              >
                <RotateCcw className="h-3 w-3 text-gold" />
                Reset
              </button>
            )}
          </div>

          {/* Project Type Filter Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
            {filters.map((f) => {
              const isActive = active === f;
              return (
                <button
                  key={f}
                  onClick={() => setActive(f)}
                  className={cn(
                    "flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition-all duration-300 border",
                    isActive
                      ? "bg-text text-surface border-text shadow-sm"
                      : "bg-surface text-stone-600 border-stone-200 hover:border-gold hover:text-ink"
                  )}
                >
                  {isActive && <span className="h-1.5 w-1.5 rounded-full bg-gold" />}
                  {f}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <Container size="wide">
        {/* Projects Grid */}
        <motion.div layout className="grid gap-8 md:grid-cols-2">
          <AnimatePresence mode="popLayout">
            {visible.map((p) => (
              <motion.article
                layout
                key={p.slug}
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.97 }}
                transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                className="group flex flex-col h-full rounded-3xl border border-stone-200/80 bg-surface overflow-hidden shadow-[0_8px_30px_rgba(0,0,0,0.03)] transition-all duration-500 hover:shadow-[0_20px_50px_rgba(0,0,0,0.08)] hover:border-gold/40"
              >
                <div className="relative aspect-[16/10] overflow-hidden bg-stone-100">
                  <SafeImage
                    src={p.images[0]}
                    alt={p.title}
                    fill
                    sizes="(max-width: 768px) 100vw, 50vw"
                    className="object-cover transition-transform duration-1000 ease-out group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/10" />

                  {/* Type Badge */}
                  <div className="absolute left-5 top-5 rounded-full border border-white/20 bg-black/60 px-4 py-1.5 text-[10px] font-bold uppercase tracking-wider text-accent backdrop-blur-md shadow-xs">
                    {p.type}
                  </div>

                  {/* Title Overlay */}
                  <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8 space-y-1">
                    <h3 className="text-2xl sm:text-3xl font-semibold tracking-tight text-white leading-tight">
                      {p.title}
                    </h3>
                    <div className="flex items-center gap-4 text-xs font-medium text-white/80">
                      {p.location && (
                        <span className="flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5 text-gold" />
                          {p.location}
                        </span>
                      )}
                      {p.year && (
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5 text-gold" />
                          {p.year}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {(p.description || p.images.length > 1 || p.video) && (
                  <div className="p-6 sm:p-8 flex-1 space-y-4">
                    {p.description && <p className="text-sm leading-relaxed text-stone-600">{p.description}</p>}
                    {p.images.length > 1 && (
                      <ul className="flex gap-2 overflow-x-auto">
                        {p.images.slice(1).map((src, i) => (
                          <li key={src} className="shrink-0">
                            <a href={src} target="_blank" rel="noopener noreferrer" className="relative block h-16 w-20 overflow-hidden rounded-lg bg-stone-100">
                              <SafeImage src={src} alt={`${p.title}, photo ${i + 2}`} fill sizes="80px" className="object-cover" />
                            </a>
                          </li>
                        ))}
                      </ul>
                    )}
                    {p.video && (
                      <a href={p.video} target="_blank" rel="noopener noreferrer" className="inline-block text-sm font-semibold text-ink underline underline-offset-4">
                        Watch the project video
                      </a>
                    )}
                  </div>
                )}
              </motion.article>
            ))}
          </AnimatePresence>
        </motion.div>

        {visible.length === 0 && (
          <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-stone-300 bg-stone-50/50 py-20 text-center px-4">
            <p className="text-xl font-semibold tracking-tight text-ink">No matching projects</p>
            <p className="mt-2 text-xs text-stone-500 max-w-sm">
              Try search keywords like villa, apartment, or location.
            </p>
          </div>
        )}
      </Container>
    </section>
  );
}

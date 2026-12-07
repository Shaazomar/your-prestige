"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Search, X, ArrowUpRight, CornerDownLeft } from "lucide-react";
import type { SuggestResponse } from "@/app/api/search/suggest/route";
import { cn } from "@/lib/utils";

interface GlobalSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const RECENTS_KEY = "prestige:recent-searches";
const MAX_RECENTS = 5;

/** One selectable row. Everything in the overlay is normalised to this. */
interface Hit {
  id: string;
  href: string;
  label: string;
  meta?: string;
  image?: string;
  /** Surface photography fills its frame; cut-outs are contained. */
  cover?: boolean;
  group: string;
}

function readRecents(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(RECENTS_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((v) => typeof v === "string") : [];
  } catch {
    return [];
  }
}

/**
 * Fullscreen search.
 *
 * Empty state shows recent searches, popular collections and popular
 * products; typing filters instantly. Enter shows every result for what was
 * typed; it opens a single suggestion only after the arrow keys (or pointer)
 * have picked one, so a search never jumps somewhere unasked.
 */
const EMPTY_RESPONSE: SuggestResponse = { brands: [], products: [], categories: [], total: 0, corrected: null };

export function GlobalSearchModal({ isOpen, onClose }: GlobalSearchModalProps) {
  const [query, setQuery] = useState("");
  const [recents, setRecents] = useState<string[]>([]);
  // -1 = nothing picked: Enter searches for the typed words.
  const [cursor, setCursor] = useState(-1);
  const [response, setResponse] = useState<SuggestResponse>(EMPTY_RESPONSE);
  // Which query `response` answers, so "nothing matches" never flashes while loading.
  const [answered, setAnswered] = useState<string | null>(null);
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      setRecents(readRecents());
      setQuery("");
      setCursor(-1);
      // Autofocus after the entry transition, or the caret lands mid-animation.
      const t = window.setTimeout(() => inputRef.current?.focus(), 120);
      return () => window.clearTimeout(t);
    }
  }, [isOpen]);

  // Server-side, debounced — never fetches on every keystroke, and a stale
  // in-flight request is aborted the moment a newer one is fired. Answers are
  // kept, so backspacing or reopening is instant.
  const seen = useRef(new Map<string, SuggestResponse>());
  useEffect(() => {
    if (!isOpen) return;
    const term = query.trim();
    setCursor(-1);
    const known = seen.current.get(term);
    if (known) {
      setResponse(known);
      setAnswered(term);
      return;
    }
    const controller = new AbortController();
    const t = window.setTimeout(() => {
      fetch(`/api/search/suggest?q=${encodeURIComponent(term)}`, { signal: controller.signal })
        .then((r) => r.json())
        .then((data: SuggestResponse) => {
          if (seen.current.size > 50) seen.current.clear();
          seen.current.set(term, data);
          setResponse(data);
          setAnswered(term);
        })
        .catch((err: unknown) => {
          if (err instanceof DOMException && err.name === "AbortError") return;
          setResponse(EMPTY_RESPONSE);
          setAnswered(query.trim());
        });
    }, 150);
    return () => {
      window.clearTimeout(t);
      controller.abort();
    };
  }, [isOpen, query]);

  // Scroll lock, preserving scroll position across open/close.
  useEffect(() => {
    if (!isOpen) return;
    const y = window.scrollY;
    const { body } = document;
    const prev = {
      position: body.style.position,
      top: body.style.top,
      width: body.style.width,
      overflowY: body.style.overflowY,
    };
    body.style.position = "fixed";
    body.style.top = `-${y}px`;
    body.style.width = "100%";
    body.style.overflowY = "scroll";
    return () => {
      Object.assign(body.style, prev);
      window.scrollTo(0, y);
    };
  }, [isOpen]);

  const trimmed = query.trim();

  const brandGroup = trimmed ? "Brands" : "Popular brands";
  const productGroup = trimmed ? "Products" : "Popular products";

  const hits = useMemo<Hit[]>(
    () => [
      ...response.brands.map((b) => ({
        id: `brand:${b.slug}`,
        href: `/brands/${b.slug}`,
        label: b.name,
        meta: `${b.count} product${b.count === 1 ? "" : "s"}`,
        group: brandGroup,
      })),
      ...response.categories.map((c) => ({
        id: `cat:${c.slug}`,
        href: c.href,
        label: c.name,
        group: "Categories",
      })),
      ...response.products.map((p) => ({
        id: `prod:${p.slug}`,
        href: `/products/${p.category}/${p.slug}`,
        label: p.name,
        meta: [p.brand, p.finish !== "Standard" && p.finish].filter(Boolean).join(" · "),
        image: p.lifestyleImage,
        cover: p.category === "tiles",
        group: productGroup,
      })),
    ],
    [response, brandGroup, productGroup]
  );

  // Keep the cursor in range as the result set shrinks under the user.
  useEffect(() => {
    setCursor((c) => (c >= hits.length ? -1 : c));
  }, [hits.length]);

  const resultsHref = `/products?q=${encodeURIComponent(trimmed)}`;

  const commit = useCallback(
    (hit: Hit) => {
      if (trimmed) {
        const next = [query.trim(), ...recents.filter((r) => r !== query.trim())].slice(
          0,
          MAX_RECENTS
        );
        setRecents(next);
        try {
          window.localStorage.setItem(RECENTS_KEY, JSON.stringify(next));
        } catch {
          // Private mode / quota — recents are a nicety, never block navigation.
        }
      }
      onClose();
      router.push(hit.href);
    },
    [onClose, query, recents, router, trimmed]
  );

  useEffect(() => {
    if (!isOpen) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setCursor((c) => (hits.length ? (c + 1) % hits.length : 0));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setCursor((c) => (hits.length ? (c <= 0 ? hits.length - 1 : c - 1) : -1));
      } else if (e.key === "Enter" && e.target === inputRef.current) {
        const hit = hits[cursor] ?? (trimmed ? { id: "all", href: resultsHref, label: trimmed, group: "" } : null);
        if (hit) {
          e.preventDefault();
          commit(hit);
        }
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [isOpen, hits, cursor, commit, onClose, trimmed, resultsHref]);

  // Keep the highlighted row in view during keyboard traversal.
  useEffect(() => {
    listRef.current
      ?.querySelector('[data-active="true"]')
      ?.scrollIntoView({ block: "nearest" });
  }, [cursor]);

  // Hits are contiguous by group, so each keeps its place in the one flat list.
  const groups: { name: string; items: { hit: Hit; index: number }[] }[] = [];
  hits.forEach((hit, index) => {
    if (groups.at(-1)?.name !== hit.group) groups.push({ name: hit.group, items: [] });
    groups.at(-1)!.items.push({ hit, index });
  });
  const loading = answered !== trimmed;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.3 } }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-[70] flex flex-col bg-canvas/97 backdrop-blur-2xl"
          role="dialog"
          aria-modal="true"
          aria-label="Search"
        >
          <div className="mx-auto flex h-full w-full max-w-4xl flex-col px-6 pb-8 pt-6 sm:px-8">
            {/* Input */}
            <div className="flex items-center gap-4 border-b border-line pb-5">
              <Search className="h-5 w-5 shrink-0 text-gold" aria-hidden="true" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search products, brands or codes…"
                aria-label="Search"
                autoComplete="off"
                className="min-w-0 flex-1 bg-transparent text-lg text-text placeholder:text-faint focus:outline-none md:text-xl"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Clear search"
                  className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-faint transition-colors hover:text-text"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="shrink-0 rounded-full border border-line px-3 py-1.5 text-[0.6875rem] tracking-wide text-faint transition-colors hover:border-line-strong hover:text-text"
              >
                ESC
              </button>
            </div>

            {/* Recents */}
            {!trimmed && recents.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 pt-6">
                <span className="text-eyebrow mr-1 text-faint">Recent</span>
                {recents.map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setQuery(r)}
                    className="rounded-full border border-line px-3.5 py-1.5 text-[0.8125rem] text-muted transition-colors duration-500 hover:border-gold hover:text-gold"
                  >
                    {r}
                  </button>
                ))}
              </div>
            )}

            {/* Results. data-lenis-prevent lets this panel scroll by itself. */}
            <div ref={listRef} data-lenis-prevent className="-mx-2 flex-1 overflow-y-auto overscroll-contain px-2 pt-6" aria-busy={loading}>
              {trimmed && !loading && response.total > 0 && (
                <div className="mb-5 flex flex-wrap items-center gap-x-4 gap-y-1">
                  <button
                    type="button"
                    onClick={() => commit({ id: "all", href: resultsHref, label: trimmed, group: "" })}
                    className="inline-flex items-center gap-2 text-sm font-semibold text-text hover:text-gold"
                  >
                    See all {response.total.toLocaleString("en-IN")} result{response.total === 1 ? "" : "s"} for “{trimmed}”
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                  {response.corrected && <span className="text-xs text-faint">Showing matches for “{response.corrected}”</span>}
                </div>
              )}
              {hits.length === 0 ? (
                <p className="py-16 text-center text-muted" role="status">
                  {loading ? "Searching…" : `Nothing matches “${trimmed}”.`}
                </p>
              ) : (
                groups.map((group) => {
                  const pictures = group.items.some(({ hit }) => hit.image);
                  return (
                    <section key={group.name} className="pb-6">
                      <h2 className="text-eyebrow pb-3 text-faint">{group.name}</h2>
                      <ul className={pictures ? "grid grid-cols-2 gap-3 sm:grid-cols-3" : "flex flex-wrap gap-2"}>
                        {group.items.map(({ hit, index }) => {
                          const active = index === cursor;
                          return (
                            <li key={hit.id} className={pictures ? "animate-rise" : undefined}>
                              <button
                                type="button"
                                data-active={active}
                                onMouseEnter={() => setCursor(index)}
                                onClick={() => commit(hit)}
                                className={cn(
                                  "group w-full text-left ring-1 transition-all duration-300",
                                  active ? "ring-gold" : "ring-line",
                                  pictures ? "block overflow-hidden rounded-2xl" : "rounded-full px-4 py-2"
                                )}
                              >
                                {pictures && (
                                  <span className={cn("relative block aspect-[4/3] overflow-hidden", hit.cover ? "bg-stone-100" : "bg-well")}>
                                    {hit.image && (
                                      <Image
                                        src={hit.image}
                                        alt=""
                                        fill
                                        sizes="(max-width: 640px) 50vw, 280px"
                                        className={cn(
                                          "transition-transform duration-700 group-hover:scale-105",
                                          hit.cover ? "object-cover" : "object-contain p-3"
                                        )}
                                      />
                                    )}
                                  </span>
                                )}
                                <span className={cn("block", pictures && "p-3")}>
                                  <span className={cn("block text-sm font-medium text-text", pictures && "line-clamp-2")}>{hit.label}</span>
                                  {hit.meta && <span className="mt-0.5 block truncate text-xs text-faint">{hit.meta}</span>}
                                </span>
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    </section>
                  );
                })
              )}
            </div>

            {/* Keyboard hints */}
            <div className="flex items-center gap-6 border-t border-line pt-5 text-[0.6875rem] text-faint">
              <span className="flex items-center gap-1.5">
                <kbd className="rounded border border-line px-1.5 py-0.5">↑</kbd>
                <kbd className="rounded border border-line px-1.5 py-0.5">↓</kbd>
                navigate
              </span>
              <span className="flex items-center gap-1.5">
                <kbd className="rounded border border-line px-1.5 py-0.5">
                  <CornerDownLeft className="h-3 w-3" />
                </kbd>
                search
              </span>
              <span className="ml-auto hidden sm:inline">{trimmed ? `${response.total.toLocaleString("en-IN")} products` : ""}</span>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

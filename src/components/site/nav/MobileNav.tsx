"use client";

import { isLinkVisible } from "@/lib/nav-visibility";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { X, ChevronRight, ChevronLeft, Search, Phone, MessageCircle, Heart } from "lucide-react";
import { telHref, waHref } from "@/lib/business";
import { SPACES } from "@/lib/spaces";
import type { StorefrontData } from "@/lib/storefront";
import { INSPIRATION_LINKS, formatCount } from "./MegaPanels";
import type { HeaderBusiness } from "../Header";

type Level = "root" | "bathware" | "tiles" | "brands" | "spaces" | "inspiration";

interface MobileNavProps {
  open: boolean;
  onClose: () => void;
  nav: StorefrontData;
  business: HeaderBusiness;
  onOpenSearch: () => void;
  onOpenQuote: () => void;
  onOpenWishlist: () => void;
}

const EASE = [0.22, 1, 0.36, 1] as const;

interface Row {
  label: string;
  href?: string;
  count?: number;
  to?: Level;
}

/**
 * Drill-down navigation drawer for touch and narrow screens — one level per
 * screen, the way large retail sites handle a deep category tree on a phone,
 * instead of an accordion that pushes everything off the bottom.
 */
export function MobileNav({ open, onClose, nav, business, onOpenSearch, onOpenQuote, onOpenWishlist }: MobileNavProps) {
  const [level, setLevel] = useState<Level>("root");
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) {
      setLevel("root");
      return;
    }
    const y = window.scrollY;
    const { body } = document;
    const prev = { position: body.style.position, top: body.style.top, width: body.style.width };
    body.style.position = "fixed";
    body.style.top = `-${y}px`;
    body.style.width = "100%";
    closeRef.current?.focus();

    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
      if (e.key !== "Tab" || !panelRef.current) return;
      const f = panelRef.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled])');
      if (!f.length) return;
      const first = f[0];
      const last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      Object.assign(body.style, prev);
      window.scrollTo(0, y);
    };
  }, [open, onClose]);

  const bath = nav.sections.find((s) => s.slug === "bathware");
  const tiles = nav.sections.find((s) => s.slug === "tiles");

  const levels: Record<Level, { title: string; rows: Row[]; all?: Row }> = {
    root: {
      title: "Menu",
      rows: [
        { label: "Bathware", to: "bathware", count: bath?.count },
        { label: "Tiles", to: "tiles", count: tiles?.count },
        { label: "Brands", to: "brands" },
        { label: "Spaces", to: "spaces" },
        { label: "Collections", href: "/collections" },
        { label: "Inspiration", to: "inspiration" },
        { label: "Offers", href: "/offers" },
        { label: "Showrooms", href: "/showrooms" },
      ].filter((r) => isLinkVisible("href" in r ? r.href : undefined, nav)) as Row[],
    },
    bathware: {
      title: "Bathware",
      all: { label: "All bathware", href: "/bathware", count: bath?.count },
      rows: (bath?.categories ?? []).map((c) => ({ label: c.name, href: c.href, count: c.count })),
    },
    tiles: {
      title: "Tiles",
      all: { label: "All tiles", href: "/tiles", count: tiles?.count },
      rows: [
        ...(tiles?.categories ?? []).map((c) => ({ label: c.name, href: c.href, count: c.count })),
        ...nav.brands.filter((b) => b.section === "tiles").map((b) => ({ label: `${b.name} tiles`, href: b.href, count: b.count })),
        ...SPACES.map((s) => ({ label: `${s.title}`, href: `/applications/${s.slug}` })),
      ],
    },
    brands: {
      title: "Brands",
      all: { label: "All brands", href: "/brands" },
      rows: [
        ...nav.brands.map((b) => ({ label: b.name, href: b.href, count: b.count })),
        ...nav.otherBrands.map((b) => ({ label: b.name, href: b.href })),
      ],
    },
    spaces: {
      title: "Spaces",
      all: { label: "All spaces", href: "/applications" },
      rows: SPACES.map((s) => ({ label: s.title, href: `/applications/${s.slug}` })),
    },
    inspiration: {
      title: "Inspiration",
      rows: INSPIRATION_LINKS.filter((l) => isLinkVisible(l.href, nav)).map((l) => ({ label: l.label, href: l.href })),
    },
  };

  const current = levels[level];

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            className="fixed inset-0 z-[60] bg-black/40 lg:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            aria-hidden="true"
          />
          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-label="Site menu"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.45, ease: EASE }}
            className="fixed inset-y-0 right-0 z-[61] flex w-full max-w-md flex-col bg-surface lg:hidden"
          >
            <div className="flex h-16 shrink-0 items-center justify-between gap-3 border-b border-line px-5">
              {level === "root" ? (
                <button
                  type="button"
                  onClick={onOpenSearch}
                  className="flex h-10 flex-1 items-center gap-2 rounded-full bg-secondary px-4 text-[0.875rem] text-faint"
                >
                  <Search className="h-4 w-4" /> Search products, codes
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setLevel("root")}
                  className="inline-flex items-center gap-1 text-[0.9375rem] font-medium"
                >
                  <ChevronLeft className="h-5 w-5" /> {current.title}
                </button>
              )}
              <button
                ref={closeRef}
                type="button"
                onClick={onClose}
                aria-label="Close menu"
                className="grid h-10 w-10 shrink-0 place-items-center rounded-full hover:bg-secondary"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto overscroll-contain" data-lenis-prevent>
              <AnimatePresence mode="wait" initial={false}>
                <motion.ul
                  key={level}
                  initial={{ opacity: 0, x: level === "root" ? -24 : 24 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: level === "root" ? -24 : 24 }}
                  transition={{ duration: 0.25, ease: EASE }}
                  className="px-5 py-3"
                >
                  {current.all && (
                    <li className="border-b border-line">
                      <Link href={current.all.href!} onClick={onClose} className="flex items-center justify-between py-4 text-[1rem] font-semibold">
                        {current.all.label}
                        {current.all.count ? <span className="tabular text-[0.8125rem] font-normal text-faint">{formatCount(current.all.count)}</span> : null}
                      </Link>
                    </li>
                  )}
                  {current.rows.map((r) => (
                    <li key={r.label + (r.href ?? r.to)} className="border-b border-line last:border-b-0">
                      {r.to ? (
                        <button
                          type="button"
                          onClick={() => setLevel(r.to!)}
                          className="flex w-full items-center justify-between py-4 text-left text-[1.0625rem] font-medium tracking-tight"
                        >
                          {r.label}
                          <ChevronRight className="h-5 w-5 text-faint" />
                        </button>
                      ) : (
                        <Link href={r.href!} onClick={onClose} className="flex items-center justify-between py-3.5 text-[0.9375rem] text-muted">
                          <span className={level === "root" ? "text-[1.0625rem] font-medium tracking-tight text-text" : ""}>{r.label}</span>
                          {r.count !== undefined && <span className="tabular text-[0.8125rem] text-faint">{formatCount(r.count)}</span>}
                        </Link>
                      )}
                    </li>
                  ))}
                </motion.ul>
              </AnimatePresence>
            </div>

            <div className="shrink-0 space-y-3 border-t border-line bg-secondary p-5">
              <div className="grid grid-cols-2 gap-2">
                <button type="button" onClick={onOpenQuote} className="h-11 rounded-full bg-text text-[0.875rem] font-semibold text-surface">
                  Get a quote
                </button>
                <button type="button" onClick={onOpenWishlist} className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-line-strong bg-surface text-[0.875rem] font-medium">
                  <Heart className="h-4 w-4" /> Saved
                </button>
              </div>
              <div className="flex items-center justify-center gap-6 text-[0.8125rem] text-muted">
                <a href={telHref(business.phone)} className="inline-flex items-center gap-1.5"><Phone className="h-4 w-4" />{business.phone}</a>
                {business.whatsapp && (
                  <a href={waHref(business.whatsapp)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5">
                    <MessageCircle className="h-4 w-4" />WhatsApp
                  </a>
                )}
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

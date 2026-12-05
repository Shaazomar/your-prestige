"use client";

import { isLinkVisible } from "@/lib/nav-visibility";
import { useState } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, CalendarCheck, Download } from "lucide-react";
import { SafeImage } from "@/components/ui/SafeImage";
import { cn } from "@/lib/utils";
import { SPACES } from "@/lib/spaces";
import type { StorefrontData } from "@/lib/storefront";

export type NavKey = "bathware" | "tiles" | "brands" | "spaces" | "collections" | "inspiration" | "offers";

export const NAV_ITEMS: { key: NavKey; label: string; href: string; panel: boolean }[] = [
  { key: "bathware", label: "Bathware", href: "/bathware", panel: true },
  { key: "tiles", label: "Tiles", href: "/tiles", panel: true },
  { key: "brands", label: "Brands", href: "/brands", panel: true },
  { key: "spaces", label: "Spaces", href: "/applications", panel: true },
  { key: "collections", label: "Collections", href: "/collections", panel: false },
  { key: "inspiration", label: "Inspiration", href: "/gallery", panel: true },
  { key: "offers", label: "Offers", href: "/offers", panel: false },
];

export const INSPIRATION_LINKS = [
  { label: "Gallery", href: "/gallery", hint: "Installed work & showroom displays" },
  { label: "Projects", href: "/portfolio", hint: "Homes, hotels and offices we've fitted" },
  { label: "Collections", href: "/collections", hint: "Curated ranges" },
  { label: "Journal", href: "/blog", hint: "Guides and ideas" },
  { label: "Testimonials", href: "/testimonials", hint: "In our clients' words" },
  { label: "Catalogues", href: "/catalogue", hint: "Brand PDFs to download" },
];

const nf = new Intl.NumberFormat("en-IN");
export const formatCount = (n: number) => nf.format(n);

interface PanelProps {
  which: NavKey;
  nav: StorefrontData;
  onNavigate: () => void;
  onQuote: () => void;
}

export function MegaPanel({ which, nav, onNavigate, onQuote }: PanelProps) {
  return (
    <div className="mx-auto w-full max-w-[110rem] px-12 py-9 xl:px-16 2xl:px-20" onClick={(e) => {
      // Any link inside closes the panel.
      if ((e.target as HTMLElement).closest("a")) onNavigate();
    }}>
      {which === "bathware" && <SectionPanel nav={nav} sectionSlug="bathware" />}
      {which === "tiles" && <SectionPanel nav={nav} sectionSlug="tiles" />}
      {which === "brands" && <BrandsPanel nav={nav} />}
      {which === "spaces" && <SpacesPanel />}
      {which === "inspiration" && <InspirationPanel nav={nav} onQuote={onQuote} />}
    </div>
  );
}

/* ——————————————————— Column primitives ——————————————————— */

function ColumnTitle({ children }: { children: React.ReactNode }) {
  return <p className="mb-4 text-[0.6875rem] font-semibold uppercase tracking-[0.18em] text-faint">{children}</p>;
}

function CountLink({
  href,
  label,
  count,
  onHover,
  active,
}: {
  href: string;
  label: string;
  count?: number;
  onHover?: () => void;
  active?: boolean;
}) {
  return (
    <Link
      href={href}
      onMouseEnter={onHover}
      onFocus={onHover}
      className={cn(
        "group flex items-baseline justify-between gap-4 rounded-lg px-2 py-1.5 -mx-2 text-[0.9375rem] transition-colors duration-200",
        active ? "bg-secondary text-text" : "text-muted hover:bg-secondary hover:text-text"
      )}
    >
      <span className="font-medium tracking-tight">{label}</span>
      {count !== undefined && <span className="tabular text-[0.75rem] text-faint">{formatCount(count)}</span>}
    </Link>
  );
}

/* ——————————————————— Bathware / Tiles ——————————————————— */

function SectionPanel({ nav, sectionSlug }: { nav: StorefrontData; sectionSlug: "bathware" | "tiles" }) {
  const section = nav.sections.find((s) => s.slug === sectionSlug);
  const categories = section?.categories ?? [];
  const [hovered, setHovered] = useState(0);
  const preview = categories[hovered];
  const brands = nav.brands.filter((b) => b.section === sectionSlug);
  const title = sectionSlug === "bathware" ? "Bathware" : "Tiles";
  const fallbackImage = sectionSlug === "bathware" ? "/bathrooms.webp" : "/premium-tile.webp";

  // Split long category lists into two columns, Samsung-style.
  const half = Math.ceil(categories.length / 2);
  const columns = categories.length > 6 ? [categories.slice(0, half), categories.slice(half)] : [categories];

  return (
    <div className="grid grid-cols-12 gap-10">
      <div className={cn(columns.length > 1 ? "col-span-5" : "col-span-3")}>
        <ColumnTitle>Shop {title}</ColumnTitle>
        {categories.length > 0 ? (
          <div className={cn("grid gap-x-8", columns.length > 1 && "grid-cols-2")}>
            {columns.map((col, ci) => (
              <ul key={ci} className="space-y-0.5">
                {col.map((c) => {
                  const idx = categories.indexOf(c);
                  return (
                    <li key={c.slug}>
                      <CountLink href={c.href} label={c.name} count={c.count} onHover={() => setHovered(idx)} active={idx === hovered} />
                    </li>
                  );
                })}
              </ul>
            ))}
          </div>
        ) : (
          <ul className="space-y-0.5">
            {SPACES.map((s) => (
              <li key={s.slug}>
                <CountLink href={`/applications/${s.slug}`} label={`${s.title} tiles`} />
              </li>
            ))}
          </ul>
        )}
        {section && (
          <Link
            href={section.href}
            className="arrow-slide mt-6 inline-flex items-center gap-2 text-[0.875rem] font-semibold text-text"
          >
            View all {title.toLowerCase()}
            {section.count > 0 && <span className="font-normal text-faint">({formatCount(section.count)})</span>}
            <ArrowRight className="h-4 w-4" />
          </Link>
        )}
      </div>

      <div className={cn(columns.length > 1 ? "col-span-2" : "col-span-3")}>
        <ColumnTitle>Top brands</ColumnTitle>
        <ul className="space-y-0.5">
          {brands.map((b) => (
            <li key={b.slug}>
              <CountLink href={`${b.href}`} label={b.name} count={b.count} />
            </li>
          ))}
        </ul>
        {sectionSlug === "tiles" && (
          <>
            <div className="my-6 h-px bg-line" />
            <ColumnTitle>Useful</ColumnTitle>
            <ul className="space-y-0.5">
              <li><CountLink href="/catalogue" label="Download catalogues" /></li>
              <li><CountLink href="/products/designer-picks" label="Designer picks" /></li>
              <li><CountLink href="/compare" label="Compare products" /></li>
            </ul>
          </>
        )}
      </div>

      {/* Featured preview — follows the hovered category. */}
      <div className={cn("grid grid-cols-5 gap-4", columns.length > 1 ? "col-span-5" : "col-span-6")}>
        <Link
          href={preview?.href ?? section?.href ?? `/${sectionSlug}`}
          className="hover-zoom group col-span-3 flex min-h-[17rem] flex-col overflow-hidden rounded-2xl border border-line bg-surface"
        >
          <div className={cn("relative flex-1 overflow-hidden", sectionSlug === "bathware" ? "bg-white" : "bg-stone-100")}>
            <SafeImage
              key={preview?.image ?? fallbackImage}
              src={preview?.image ?? section?.image ?? fallbackImage}
              alt={preview?.name ?? title}
              fill
              sizes="30vw"
              // Bathware photography is cut-out product shots — contain them;
              // tile photography is surface texture — let it fill.
              className={sectionSlug === "bathware" && preview?.image ? "object-contain p-5" : "object-cover"}
              lightSkeleton
            />
          </div>
          <div className="flex items-end justify-between gap-3 border-t border-line px-5 py-4">
            <div>
              <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.18em] text-faint">Featured</p>
              <p className="mt-0.5 text-[1.0625rem] font-medium tracking-tight">{preview?.name ?? `All ${title}`}</p>
            </div>
            <p className="inline-flex shrink-0 items-center gap-1 text-[0.8125rem] text-muted group-hover:text-text">
              {preview ? `${formatCount(preview.count)} products` : "Explore the range"}
              <ArrowUpRight className="h-3.5 w-3.5" />
            </p>
          </div>
        </Link>
        <div className="col-span-2 flex flex-col gap-4">
          <Link
            href="/book-visit"
            className="group flex flex-1 flex-col justify-between rounded-2xl bg-night p-5 text-white transition-colors hover:bg-night/85"
          >
            <CalendarCheck className="h-5 w-5 text-gold" aria-hidden="true" />
            <div>
              <p className="text-[1.0625rem] font-medium leading-snug tracking-tight">
                See it in person before you choose
              </p>
              <p className="mt-2 inline-flex items-center gap-1 text-[0.8125rem] text-white/60 group-hover:text-white">
                Book a showroom visit <ArrowRight className="h-3.5 w-3.5" />
              </p>
            </div>
          </Link>
          <Link
            href="/catalogue"
            className="group flex items-center justify-between gap-3 rounded-2xl border border-line p-4 transition-colors hover:border-line-strong"
          >
            <span className="text-[0.875rem] font-medium">Brand catalogues</span>
            <Download className="h-4 w-4 text-muted group-hover:text-text" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
}

/* ——————————————————— Brands ——————————————————— */

function BrandsPanel({ nav }: { nav: StorefrontData }) {
  return (
    <div className="grid grid-cols-12 gap-10">
      <div className="col-span-8">
        <ColumnTitle>Shop by brand</ColumnTitle>
        <ul className="grid grid-cols-3 gap-3">
          {nav.brands.map((b) => (
            <li key={b.slug}>
              <Link
                href={b.href}
                className="group flex min-h-[5.5rem] items-center gap-4 rounded-2xl border border-line p-3 transition-all duration-300 hover:border-line-strong hover:shadow-depth"
              >
                {/* The brand's own logo or nothing: never a product photo standing in for it. */}
                {b.logo && (
                  <span className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-well ring-1 ring-line">
                    <span className="absolute inset-2">
                      <SafeImage src={b.logo} alt="" fill sizes="64px" className="object-contain" lightSkeleton />
                    </span>
                  </span>
                )}
                <span className="min-w-0">
                  <span className="block text-[1rem] font-semibold tracking-tight text-text">{b.name}</span>
                  <span className="mt-0.5 block truncate text-[0.75rem] text-faint">
                    {formatCount(b.count)} products
                    {b.categories[0] ? ` · ${b.categories.slice(0, 2).map((c) => c.name).join(", ")}` : ""}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <Link href="/brands" className="arrow-slide mt-6 inline-flex items-center gap-2 text-[0.875rem] font-semibold text-text">
          Explore all brands <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {nav.otherBrands.length > 0 && (
        <div className="col-span-4 border-l border-line pl-10">
          <ColumnTitle>Also in our showrooms</ColumnTitle>
          <ul className="columns-3 gap-6 text-[0.8125rem]">
            {nav.otherBrands.map((b) => (
              <li key={b.slug} className="break-inside-avoid py-1">
                <Link href={b.href} className="text-muted transition-colors hover:text-text">
                  {b.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

/* ——————————————————— Spaces ——————————————————— */

function SpacesPanel() {
  return (
    <div>
      <div className="mb-4 flex items-baseline justify-between">
        <ColumnTitle>Shop by space</ColumnTitle>
        <Link href="/applications" className="arrow-slide inline-flex items-center gap-2 text-[0.8125rem] font-semibold">
          All spaces <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
      {/* Uneven widths on purpose — the bathroom, where most of the range lives, leads. */}
      <ul className="grid grid-cols-[1.6fr_1fr_1fr_1fr_1fr] gap-3">
        {SPACES.map((s, i) => (
          <li key={s.slug}>
            <Link href={`/applications/${s.slug}`} className="hover-zoom group relative block h-56 overflow-hidden rounded-2xl bg-stone-100">
              <SafeImage src={s.image} alt={s.title} fill sizes={i === 0 ? "28vw" : "16vw"} className="object-cover" lightSkeleton />
              <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/0 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-4 text-white">
                <p className="text-[1rem] font-medium tracking-tight">{s.title}</p>
                <p className="text-[0.75rem] text-white/70">{s.subtitle}</p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ——————————————————— Inspiration ——————————————————— */

function InspirationPanel({ nav, onQuote }: { nav: StorefrontData; onQuote: () => void }) {
  return (
    <div className="grid grid-cols-12 gap-10">
      <div className="col-span-4">
        <ColumnTitle>Get inspired</ColumnTitle>
        <ul className="grid grid-cols-2 gap-x-6 gap-y-4">
          {INSPIRATION_LINKS.filter((l) => isLinkVisible(l.href, nav)).map((l) => (
            <li key={l.href}>
              <Link href={l.href} className="group block">
                <span className="block text-[0.9375rem] font-medium tracking-tight text-text group-hover:underline group-hover:underline-offset-4">
                  {l.label}
                </span>
                <span className="mt-0.5 block text-[0.75rem] leading-snug text-faint">{l.hint}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
      <Link href="/gallery" className="hover-zoom group relative col-span-5 block h-64 overflow-hidden rounded-2xl bg-stone-100">
        <SafeImage src="/showrooms/showroom-04.webp" alt="Prestige showroom display" fill sizes="35vw" className="object-cover" lightSkeleton />
        <div className="absolute inset-0 bg-gradient-to-r from-black/55 via-black/10 to-transparent" />
        <div className="absolute bottom-0 left-0 max-w-xs p-6 text-white">
          <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.18em] text-white/70">Gallery</p>
          <p className="mt-1.5 text-xl font-medium leading-snug tracking-tight">Real installations, photographed in our showrooms</p>
        </div>
      </Link>
      <div className="col-span-3 flex flex-col justify-between rounded-2xl bg-secondary p-6">
        <div>
          <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.18em] text-faint">Planning a project?</p>
          <p className="mt-2 text-[1.0625rem] font-medium leading-snug tracking-tight">
            Send us your floor plan — we&rsquo;ll put together a room-by-room selection.
          </p>
        </div>
        <button
          type="button"
          onClick={onQuote}
          className="mt-6 inline-flex h-10 items-center justify-center rounded-full bg-text px-5 text-[0.8125rem] font-semibold text-surface transition-colors hover:bg-graphite"
        >
          Request a quote
        </button>
      </div>
    </div>
  );
}

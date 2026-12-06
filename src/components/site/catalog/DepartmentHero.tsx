import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { SafeImage } from "@/components/ui/SafeImage";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { Reveal } from "@/components/motion/Reveal";
import { cn } from "@/lib/utils";
import type { StorefrontBrand, StorefrontSection } from "@/lib/storefront";
import { approxCount } from "@/lib/format-count";


/**
 * Department opener for `/bathware` and `/tiles`: an editorial headline with
 * live numbers and brand shortcuts beside an offset photograph, then the
 * department's categories as picture cards — two leading at a larger size,
 * the rest compact — before the product grid takes over.
 */
export function DepartmentHero({
  section,
  brands,
  eyebrow,
  title,
  description,
  image,
  extraLinks = [],
}: {
  section: StorefrontSection | undefined;
  brands: StorefrontBrand[];
  eyebrow: string;
  title: string;
  description: string;
  image: string;
  /** Shown as compact cards when the department has no sub-categories. */
  extraLinks?: { label: string; href: string; image?: string }[];
}) {
  const cats = section?.categories ?? [];
  const [a, b, ...rest] = cats;

  return (
    <section className="bg-canvas pb-12 pt-24 lg:pb-16 lg:pt-[7.5rem]">
      <Container size="wide">
        <Breadcrumbs items={[{ label: section?.name ?? title }]} />

        <div className="mt-8 grid gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="flex flex-col justify-center lg:col-span-6">
            <p className="text-eyebrow mb-5 text-gold-ink">{eyebrow}</p>
            <h1 className="text-h1 text-text">{title}</h1>
            <p className="text-lead mt-5 max-w-lg">{description}</p>

            <dl className="mt-8 flex flex-wrap gap-x-10 gap-y-4 border-t border-line pt-6">
              {section && section.count > 0 && <Fact value={approxCount(section.count)} label="Products online" />}
              {cats.length > 0 && <Fact value={String(cats.length)} label="Categories" />}
              {brands.length > 0 && <Fact value={String(brands.length)} label={brands.length === 1 ? "Brand" : "Brands"} />}
            </dl>

            {brands.length > 0 && (
              <div className="mt-6 flex flex-wrap items-center gap-2">
                <span className="mr-1 text-[0.75rem] text-faint">Shop by brand</span>
                {brands.map((br) => (
                  <Link
                    key={br.slug}
                    href={`?brand=${encodeURIComponent(br.name)}`}
                    scroll={false}
                    className="rounded-full border border-line bg-surface px-3.5 py-1.5 text-[0.8125rem] font-medium text-muted transition-colors hover:border-line-strong hover:text-text"
                  >
                    {br.name}
                  </Link>
                ))}
              </div>
            )}
          </div>

          <Reveal className="lg:col-span-6">
            <div className="relative lg:ml-10">
              <div className="relative aspect-[5/4] overflow-hidden rounded-[1.75rem] bg-stone-200">
                <SafeImage src={image} alt="" fill priority sizes="(max-width:1024px) 100vw, 45vw" className="object-cover" />
              </div>
              {/* Overlapping caption card — breaks the photo's edge on purpose. */}
              {a && (
                <Link
                  href={a.href}
                  className="group absolute -bottom-6 -left-4 hidden w-64 items-center gap-4 rounded-2xl bg-surface p-3 pr-5 shadow-lift ring-1 ring-line sm:flex lg:-left-10"
                >
                  <span className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-white">
                    {a.image && <SafeImage src={a.image} alt="" fill sizes="64px" className="object-contain p-1.5" lightSkeleton />}
                  </span>
                  <span>
                    <span className="block text-[0.6875rem] uppercase tracking-[0.14em] text-faint">Most popular</span>
                    <span className="block text-[0.9375rem] font-medium text-text group-hover:underline">{a.name}</span>
                  </span>
                </Link>
              )}
            </div>
          </Reveal>
        </div>

        {/* Categories */}
        {cats.length > 0 ? (
          <div className="mt-16 grid grid-cols-2 gap-3 md:grid-cols-6 lg:grid-cols-12 lg:gap-4">
            {[a, b].filter(Boolean).map((c, i) => (
              <Link
                key={c!.slug}
                href={c!.href}
                className="group relative col-span-2 flex h-48 items-end overflow-hidden rounded-[1.5rem] bg-white p-5 ring-1 ring-line transition-shadow duration-500 hover:shadow-lift md:col-span-3 lg:col-span-3 lg:h-auto lg:min-h-[19rem]"
              >
                {c!.image && (
                  <SafeImage src={c!.image} alt="" fill sizes="25vw" className={cn("object-contain p-8 pb-20 transition-transform duration-700 group-hover:scale-105", i === 1 && "lg:p-10 lg:pb-20")} lightSkeleton />
                )}
                <div className="relative flex w-full items-end justify-between">
                  <div>
                    <p className="text-h4 text-on-gold">{c!.name}</p>
                    <p className="tabular text-sm text-on-gold/55">{approxCount(c!.count)} products</p>
                  </div>
                  <ArrowUpRight className="h-5 w-5 text-on-gold/55 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-on-gold" />
                </div>
              </Link>
            ))}
            <div className="col-span-2 grid grid-cols-2 gap-3 md:col-span-6 lg:col-span-6 lg:gap-4">
            {rest.map((c) => (
              <Link
                key={c.slug}
                href={c.href}
                className="group flex items-center gap-3 rounded-2xl bg-white p-3 ring-1 ring-line transition-all duration-300 hover:ring-line-strong"
              >
                <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-white">
                  {c.image && <SafeImage src={c.image} alt="" fill sizes="56px" className="object-contain p-1.5 transition-transform duration-500 group-hover:scale-110" lightSkeleton />}
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-[0.875rem] font-medium text-on-gold">{c.name}</span>
                  <span className="tabular block text-[0.75rem] text-on-gold/55">{approxCount(c.count)}</span>
                </span>
              </Link>
            ))}
            </div>
          </div>
        ) : (
          extraLinks.length > 0 && (
            <ul className="mt-16 grid grid-cols-2 gap-3 md:grid-cols-5 lg:gap-4">
              {extraLinks.map((l, i) => (
                <li key={l.href} className={cn(i % 2 === 1 && "md:mt-8")}>
                  <Link href={l.href} className="hover-zoom group block">
                    <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-stone-200">
                      {l.image && <SafeImage src={l.image} alt="" fill sizes="20vw" className="object-cover" />}
                    </div>
                    <p className="mt-2.5 text-[0.9375rem] font-medium text-text">{l.label}</p>
                  </Link>
                </li>
              ))}
            </ul>
          )
        )}
      </Container>
    </section>
  );
}

function Fact({ value, label }: { value: string; label: string }) {
  return (
    <div>
      <dt className="sr-only">{label}</dt>
      <dd>
        <span className="tabular block text-2xl font-medium tracking-tight text-text">{value}</span>
        <span className="text-[0.75rem] text-faint">{label}</span>
      </dd>
    </div>
  );
}

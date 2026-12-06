import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, ArrowRight } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { SafeImage } from "@/components/ui/SafeImage";
import { Reveal } from "@/components/motion/Reveal";
import { ButtonLink } from "@/components/ui/Button";
import { getStorefront, type StorefrontBrand } from "@/lib/storefront";
import { siteUrl } from "@/lib/site-config";
import { cn } from "@/lib/utils";
import { approxCount } from "@/lib/format-count";

export const metadata: Metadata = {
  title: { absolute: "Jaquar, Essco, Artize & Tile Brands in Mangalore | Prestige" },
  description:
    "Jaquar (authorised dealer), Artize, Essco and tile brands in Mangalore (Mangaluru). Browse products by brand and visit our showrooms.",
  // Was unset: no canonical at all, on the page every brand and brand ×
  // category page ultimately links back to.
  alternates: { canonical: `${siteUrl}/brands` },
};

export const revalidate = 600;


/**
 * Brand directory. Brands with products online are presented editorially —
 * the largest range at full width, the rest in deliberately uneven rows —
 * and every other brand the showrooms carry follows as an A–Z index, so no
 * brand in the CMS is left out but none with an empty page is oversold.
 */
export default async function BrandsPage() {
  const { brands, otherBrands, totalProducts } = await getStorefront();
  const [lead, ...rest] = brands;
  const bathRest = rest.filter((b) => b.section !== "tiles");
  const tileBrands = rest.filter((b) => b.section === "tiles");

  const byLetter = new Map<string, typeof otherBrands>();
  for (const b of otherBrands) {
    const l = b.name[0].toUpperCase();
    byLetter.set(l, [...(byLetter.get(l) ?? []), b]);
  }

  return (
    <>
      {/* ——— Opener ——— */}
      <section className="bg-canvas pb-14 pt-36 lg:pb-20 lg:pt-44">
        <Container size="wide">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-7">
              <p className="text-eyebrow mb-5 text-gold-ink">Our partners</p>
              <h1 className="text-h1 text-text">
                The houses behind <span className="serif-accent">every surface</span> we sell.
              </h1>
              <p className="text-lead mt-6 max-w-xl">
                Authorised partners — not resellers. Browse each brand&rsquo;s range by category, or see it installed at full scale in our showrooms.
              </p>
            </div>
            <dl className="grid grid-cols-3 gap-6 border-t border-line pt-6 lg:col-span-5 lg:border-l lg:border-t-0 lg:pl-10 lg:pt-0">
              <Stat value={brands.length} label="Brands online" />
              <Stat value={brands.length + otherBrands.length} label="In our showrooms" />
              <Stat value={totalProducts} label="Products to browse" />
            </dl>
          </div>

          {brands.length > 0 && (
            <nav aria-label="Jump to brand" className="mt-12 flex flex-wrap gap-2">
              {brands.map((b) => (
                <a
                  key={b.slug}
                  href={`#${b.slug}`}
                  className="rounded-full border border-line bg-surface px-4 py-2 text-[0.8125rem] font-medium text-muted transition-colors hover:border-line-strong hover:text-text"
                >
                  {b.name} <span className="tabular text-faint">{approxCount(b.count)}</span>
                </a>
              ))}
              {otherBrands.length > 0 && (
                <a href="#a-z" className="rounded-full px-4 py-2 text-[0.8125rem] font-medium text-muted underline-offset-4 hover:underline">
                  + {otherBrands.length} more A–Z
                </a>
              )}
            </nav>
          )}
        </Container>
      </section>

      {/* ——— Lead brand ——— */}
      {lead && (
        <section className="bg-surface py-16 lg:py-24">
          <Container size="wide">
            <Reveal>
              <article id={lead.slug} className="grid scroll-mt-32 gap-8 lg:grid-cols-12 lg:gap-12">
                <div className="flex flex-col justify-between lg:col-span-4">
                  <div>
                    <p className="text-eyebrow mb-4 text-faint">Largest range</p>
                    <BrandMark logo={lead.logo} name={lead.name} className="mb-5 h-[4.5rem] w-60" />
                    <h2 className="text-display font-medium text-text">{lead.name}</h2>
                    <p className="mt-4 text-[0.9375rem] text-muted">
                      {lead.shortDescription ?? `${approxCount(lead.count)} products across ${lead.categories.length} categories.`}
                    </p>
                  </div>
                  <CategoryList brand={lead} max={10} />
                </div>
                <Link href={lead.href} className="group grid grid-cols-3 grid-rows-2 gap-3 lg:col-span-8 lg:h-[34rem]">
                  {lead.images.slice(0, 3).map((src, i) => (
                    <div
                      key={src}
                      className={cn(
                        "relative overflow-hidden rounded-[1.5rem] bg-white ring-1 ring-line",
                        i === 0 ? "col-span-2 row-span-2 aspect-square lg:aspect-auto" : "aspect-square lg:aspect-auto"
                      )}
                    >
                      <SafeImage src={src} alt="" fill sizes="(max-width:1024px) 60vw, 40vw" className="object-contain p-[12%] transition-transform duration-700 group-hover:scale-105" lightSkeleton />
                    </div>
                  ))}
                </Link>
              </article>
            </Reveal>
          </Container>
        </section>
      )}

      {/* ——— Bathware brands, uneven pair ——— */}
      {bathRest.length > 0 && (
        <section className="bg-canvas py-16 lg:py-24">
          <Container size="wide">
            <div className="grid gap-5 lg:grid-cols-12">
              {bathRest.map((b, i) => (
                <Reveal key={b.slug} delay={i * 0.08} className={cn(i % 2 === 0 ? "lg:col-span-7" : "lg:col-span-5 lg:mt-24")}>
                  <BrandFeature brand={b} tall={i % 2 === 0} />
                </Reveal>
              ))}
            </div>
          </Container>
        </section>
      )}

      {/* ——— Tile brands, texture-led ——— */}
      {tileBrands.length > 0 && (
        <section className="bg-surface py-16 lg:py-24">
          <Container size="wide">
            <div className="mb-10 flex items-end justify-between gap-6">
              <h2 className="text-h3 text-text">Surfaces &amp; tiles</h2>
              <Link href="/tiles" className="arrow-slide inline-flex items-center gap-2 text-sm font-semibold">
                All tiles <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="grid gap-5 md:grid-cols-12">
              {tileBrands.map((b, i) => (
                <Reveal
                  key={b.slug}
                  delay={i * 0.08}
                  className={cn(i === 0 ? "md:col-span-6" : i === 1 ? "md:col-span-4 md:mt-16" : "md:col-span-2 md:mt-32", i > 2 && "md:col-span-4")}
                >
                  <Link id={b.slug} href={b.href} className="hover-zoom group block scroll-mt-32">
                    <div className={cn("relative overflow-hidden rounded-[1.5rem] bg-stone-100", i === 0 ? "aspect-[4/3]" : i === 1 ? "aspect-[4/5]" : "aspect-[3/5]")}>
                      {b.images[0] && <SafeImage src={b.images[0]} alt={b.name} fill sizes="(max-width:768px) 100vw, 40vw" className="object-cover" lightSkeleton />}
                    </div>
                    <BrandMark logo={b.logo} name={b.name} className="mt-4 h-10 w-32" />
                    <div className="mt-3 flex items-baseline justify-between gap-3">
                      <h3 className="text-h4 text-text">{b.name}</h3>
                      <span className="tabular text-sm text-faint">{approxCount(b.count)}</span>
                    </div>
                  </Link>
                </Reveal>
              ))}
            </div>
          </Container>
        </section>
      )}

      {/* ——— A–Z of everything else ——— */}
      {otherBrands.length > 0 && (
        <section id="a-z" className="scroll-mt-28 border-t border-line bg-canvas py-16 lg:py-24">
          <Container size="wide">
            <div className="grid gap-10 lg:grid-cols-12">
              <div className="lg:col-span-4">
                <p className="text-eyebrow mb-4 text-gold-ink">Also in our showrooms</p>
                <h2 className="text-h3 text-text">More brands, on the floor today</h2>
                <p className="mt-4 max-w-sm text-[0.9375rem] text-muted">
                  Not online yet — ask at any showroom, or message us for availability and samples.
                </p>
                <ButtonLink href="/book-visit" variant="outline" className="mt-6">
                  Book a visit <ArrowUpRight className="h-4 w-4" />
                </ButtonLink>
              </div>
              <div className="grid grid-cols-2 gap-x-8 gap-y-8 sm:grid-cols-3 lg:col-span-8 lg:grid-cols-4">
                {[...byLetter.entries()].map(([letter, list]) => (
                  <div key={letter}>
                    <p className="mb-2 border-b border-line pb-2 text-[0.75rem] font-semibold text-faint">{letter}</p>
                    <ul className="space-y-1.5">
                      {list.map((b) => (
                        <li key={b.slug}>
                          {b.logo ? (
                            <Link href={b.href} aria-label={b.name} className="block w-36 rounded-lg bg-white px-3 py-2 ring-1 ring-line transition-shadow hover:shadow-depth">
                              <span className="relative block h-8">
                                <SafeImage src={b.logo} alt={b.name} fill sizes="144px" className="object-contain" lightSkeleton />
                              </span>
                            </Link>
                          ) : (
                            <Link href={b.href} className="text-[0.9375rem] text-text transition-colors hover:text-gold-ink">
                              {b.name}
                            </Link>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          </Container>
        </section>
      )}

      {/* ——— Trade ——— */}
      <section className="border-t border-line bg-secondary py-16 lg:py-20">
        <Container size="wide" className="flex flex-col items-start justify-between gap-8 md:flex-row md:items-center">
          <div>
            <p className="text-eyebrow mb-3 text-gold-ink">Trade programme</p>
            <h2 className="text-h3 text-text">Architects &amp; builders: partner with us</h2>
            <p className="mt-3 max-w-xl text-[0.9375rem] text-muted">
              Priority sampling, dedicated account managers and project-scale pricing across every brand we carry.
            </p>
          </div>
          <Link
            href="/contact"
            className="inline-flex h-12 shrink-0 items-center gap-2 rounded-full bg-gold px-7 text-sm font-semibold text-on-gold transition-colors hover:bg-gold-bright"
          >
            Register your practice <ArrowUpRight className="h-4 w-4" />
          </Link>
        </Container>
      </section>
    </>
  );
}

/** The brand's own logo on a white tile (logos are drawn for light grounds); nothing if none is set. */
function BrandMark({ logo, name, className }: { logo: string | null; name: string; className?: string }) {
  if (!logo) return null;
  return (
    <span className={cn("relative block rounded-xl bg-white px-4 py-2 ring-1 ring-line", className)}>
      <span className="relative block h-full w-full">
        <SafeImage src={logo} alt={`${name} logo`} fill sizes="176px" className="object-contain object-left" lightSkeleton />
      </span>
    </span>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <div>
      <dt className="sr-only">{label}</dt>
      <dd>
        <span className="tabular block text-3xl font-medium tracking-tight text-text">{approxCount(value)}</span>
        <span className="mt-1 block text-[0.75rem] text-faint">{label}</span>
      </dd>
    </div>
  );
}

function CategoryList({ brand, max }: { brand: StorefrontBrand; max: number }) {
  if (brand.categories.length === 0) return null;
  return (
    <div className="mt-8">
      <ul className="divide-y divide-line border-y border-line">
        {brand.categories.slice(0, max).map((c) => (
          <li key={c.slug}>
            <Link href={c.href} className="group flex items-center justify-between py-2.5 text-[0.9375rem]">
              <span className="text-text group-hover:text-gold-ink">{c.name}</span>
              <span className="tabular text-[0.8125rem] text-faint">{approxCount(c.count)}</span>
            </Link>
          </li>
        ))}
      </ul>
      <Link href={brand.href} className="arrow-slide mt-5 inline-flex items-center gap-2 text-sm font-semibold text-text">
        Shop {brand.name} <ArrowRight className="h-4 w-4" />
      </Link>
    </div>
  );
}

function BrandFeature({ brand, tall }: { brand: StorefrontBrand; tall: boolean }) {
  return (
    <article id={brand.slug} className="scroll-mt-32 overflow-hidden rounded-[1.75rem] bg-surface ring-1 ring-line">
      <Link href={brand.href} className="group grid grid-cols-2 gap-px bg-line">
        {brand.images.slice(0, 2).map((src) => (
          <div key={src} className={cn("relative bg-white", tall ? "aspect-[4/5]" : "aspect-square")}>
            <SafeImage src={src} alt="" fill sizes="(max-width:1024px) 50vw, 25vw" className="object-contain p-[14%] transition-transform duration-700 group-hover:scale-105" lightSkeleton />
          </div>
        ))}
      </Link>
      <div className="p-6 md:p-8">
        <BrandMark logo={brand.logo} name={brand.name} className="mb-4 h-12 w-40" />
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="text-h2 text-text">{brand.name}</h2>
          <span className="tabular text-sm text-faint">{approxCount(brand.count)} products</span>
        </div>
        <ul className="mt-5 flex flex-wrap gap-2">
          {brand.categories.map((c) => (
            <li key={c.slug}>
              <Link
                href={c.href}
                className="inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-[0.8125rem] text-muted transition-colors hover:border-line-strong hover:text-text"
              >
                {c.name} <span className="tabular text-faint">{approxCount(c.count)}</span>
              </Link>
            </li>
          ))}
        </ul>
        <Link href={brand.href} className="arrow-slide mt-6 inline-flex items-center gap-2 text-sm font-semibold text-text">
          Shop {brand.name} <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </article>
  );
}

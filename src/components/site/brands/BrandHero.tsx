import Image from "next/image";
import { ArrowDown } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { SafeImage } from "@/components/ui/SafeImage";
import type { BrandView } from "@/lib/brands";
import { isAuthorisedBrand } from "@/lib/seo-copy";

/**
 * Full-bleed brand hero. Video is optional and never blocks render — the
 * poster (or a cover image when there's no video at all) paints immediately,
 * and the `<video>` element itself streams in after. No JS is needed for any
 * of this: autoplay/muted/loop/playsInline is plain HTML, and the poster
 * *is* the graceful fallback while the video loads or if it never does.
 */
export function BrandHero({
  brand,
  showcase = [],
  showcaseCover = false,
}: {
  brand: BrandView;
  /** Product photographs for the no-media fallback layout. */
  showcase?: string[];
  /** Fill the frames (tile textures) instead of containing cut-outs. */
  showcaseCover?: boolean;
}) {
  const poster = brand.heroPoster ?? brand.banner ?? brand.mobileCoverImage ?? undefined;
  const fallbackImage = brand.banner ?? brand.mobileCoverImage;

  // No video and no cover image in the CMS: rather than a full-height empty
  // black block, open editorially with the brand's own product photography.
  // The video/image paths below are untouched — this only replaces the void.
  if (!brand.heroVideo && !fallbackImage && showcase.length > 0) {
    return (
      <section className="bg-canvas pb-14 pt-6 lg:pb-20">
        <Container size="wide">
          <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-14">
            <div className="lg:col-span-5">
              {brand.logo && (
                <div className="relative mb-6 h-12 w-32">
                  <Image src={brand.logo} alt="" fill sizes="128px" className="object-contain object-left" />
                </div>
              )}
              <p className="text-eyebrow mb-4 text-gold-ink">{isAuthorisedBrand(brand.slug) ? "Authorised dealer" : "Available at Prestige"}</p>
              <h1 className="text-display text-text">{brand.name}</h1>
              <p className="text-lead mt-6 max-w-md">
                {brand.description ?? `The complete ${brand.name} range, displayed at full scale across our Mangaluru showrooms.`}
              </p>
              <a
                href="#products"
                className="mt-8 inline-flex h-12 items-center gap-2 rounded-full bg-text px-7 text-sm font-semibold text-surface transition-colors hover:bg-graphite"
              >
                Explore {brand.productCount > 0 ? `${brand.productCount.toLocaleString("en-IN")} products` : "products"}
                <ArrowDown className="h-4 w-4" />
              </a>
            </div>
            <div className="grid grid-cols-3 grid-rows-2 gap-3 lg:col-span-7 lg:h-[30rem]">
              {showcase.slice(0, 3).map((src, i) => (
                <div
                  key={src}
                  className={`relative overflow-hidden rounded-[1.5rem] bg-white ring-1 ring-line ${i === 0 ? "col-span-2 row-span-2 aspect-square lg:aspect-auto" : "aspect-square lg:aspect-auto"}`}
                >
                  <SafeImage src={src} alt="" fill priority={i === 0} sizes="(max-width:1024px) 60vw, 35vw" className={showcaseCover ? "object-cover" : "object-contain p-[12%]"} lightSkeleton />
                </div>
              ))}
            </div>
          </div>
        </Container>
      </section>
    );
  }

  return (
    <section className="relative flex h-[70vh] min-h-[420px] w-full items-end overflow-hidden bg-ink text-ivory md:h-[82vh]">
      <div className="absolute inset-0">
        {brand.heroVideo ? (
          <video
            className="h-full w-full object-cover"
            autoPlay
            muted
            loop
            playsInline
            poster={poster}
            aria-hidden="true"
          >
            <source src={brand.heroVideo} />
          </video>
        ) : fallbackImage ? (
          <Image
            src={fallbackImage}
            alt={`${brand.name} products on display at Prestige`}
            fill
            priority
            sizes="100vw"
            className="object-cover object-center"
          />
        ) : (
          <div className="h-full w-full bg-gradient-to-br from-ink to-ink/70" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/40 to-ink/10" />
      </div>

      <Container size="wide" className="relative pb-16 pt-40 md:pb-24">
        {brand.logo && (
          <div className="relative mb-6 h-14 w-36">
            <Image src={brand.logo} alt="" fill sizes="144px" className="object-contain object-left brightness-0 invert" />
          </div>
        )}
        <p className="text-eyebrow mb-4 text-gold">Authorised Partner</p>
        <h1 className="text-display-lg max-w-3xl">{brand.name}</h1>
        <p className="mt-6 max-w-xl text-lg leading-relaxed text-ivory/70">
          {brand.description ?? `The complete ${brand.name} range, displayed at full scale across our Mangaluru showrooms.`}
        </p>
        <a
          href="#products"
          className="mt-9 inline-flex items-center gap-2 rounded-full bg-gold px-7 py-3 text-sm font-semibold text-ink transition-colors hover:bg-gold-bright"
        >
          Explore Products
          <ArrowDown className="h-4 w-4" />
        </a>
      </Container>
    </section>
  );
}

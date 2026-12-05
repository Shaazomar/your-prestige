import Link from "next/link";
import { ArrowRight, Star } from "lucide-react";
import { getPublishedTestimonials, type TestimonialItem } from "@/lib/testimonials";
import { Container } from "@/components/ui/Container";
import { Reveal } from "@/components/motion/Reveal";

function getInitials(name: string) {
  const cleanName = name.replace(/^(Ar\.|Dr\.|Mr\.|Mrs\.|Ms\.)\s+/i, "");
  const parts = cleanName.split(/\s+/).filter((p) => p !== "&" && p.toLowerCase() !== "and");
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return parts[0] ? parts[0][0].toUpperCase() : "";
}

/**
 * Voices: the first testimonial set at editorial scale on a dark ground, the
 * rest as a staggered column of compact quotes beside it.
 */
export async function Testimonials() {
  const list = await getPublishedTestimonials();
  if (list.length === 0) return null;
  const [lead, ...rest] = list;

  return (
    <section className="bg-secondary py-24 lg:py-32">
      <Container size="wide">
        <div className="mb-12 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between lg:mb-16">
          <div>
            <p className="text-eyebrow mb-5 text-gold-ink">Voices of Prestige</p>
            <h2 className="text-h2 max-w-2xl text-text">
              Trusted by homeowners, <span className="serif-accent">architects &amp; builders.</span>
            </h2>
          </div>
          <Link href="/testimonials" className="arrow-slide inline-flex items-center gap-2 text-sm font-semibold text-text">
            Read all stories <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid gap-5 lg:grid-cols-12 lg:gap-6">
          <Reveal className={rest.length ? "lg:col-span-6" : "lg:col-span-12"}>
            <figure className="relative flex h-full min-h-[26rem] flex-col overflow-hidden rounded-[1.75rem] bg-night p-8 text-white md:p-12">
              <span aria-hidden className="pointer-events-none absolute right-8 top-6 select-none font-serif text-[12rem] leading-[0.75] text-white/[0.06]">
                &rdquo;
              </span>
              <Rating value={lead.rating} />
              <blockquote className="relative flex flex-1 items-center py-10 font-serif text-[clamp(1.75rem,3vw,2.75rem)] italic leading-[1.25] tracking-[-0.01em] text-white">
                <p>&ldquo;{lead.quote}&rdquo;</p>
              </blockquote>
              <Caption t={lead} dark />
            </figure>
          </Reveal>

          <div className={rest.length ? "grid gap-5 sm:grid-cols-2 lg:col-span-6 lg:gap-6" : "hidden"}>
            {rest.slice(0, 4).map((t, i) => (
              <Reveal key={t.id} delay={0.06 * i} className={i % 2 === 1 ? "sm:mt-10" : ""}>
                <figure className="flex h-full flex-col justify-between rounded-[1.5rem] bg-surface p-6 ring-1 ring-line transition-shadow duration-500 hover:shadow-lift">
                  <div>
                    <Rating value={t.rating} />
                    <blockquote className="mt-4 line-clamp-6 text-[0.9375rem] leading-relaxed text-muted">&ldquo;{t.quote}&rdquo;</blockquote>
                  </div>
                  <Caption t={t} />
                </figure>
              </Reveal>
            ))}
          </div>
        </div>
      </Container>
    </section>
  );
}

function Rating({ value }: { value: number }) {
  return (
    <div className="flex gap-0.5" role="img" aria-label={`${value} out of 5 stars`}>
      {Array.from({ length: value }).map((_, s) => (
        <Star key={s} className="h-4 w-4 fill-gold text-gold" />
      ))}
    </div>
  );
}

function Caption({ t, dark = false }: { t: TestimonialItem; dark?: boolean }) {
  return (
    <figcaption className={`mt-8 flex items-center gap-3 border-t pt-5 ${dark ? "border-white/15" : "border-line"}`}>
      <span
        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[0.8125rem] font-semibold ${dark ? "bg-gold text-on-gold" : "bg-secondary text-text"}`}
      >
        {getInitials(t.name)}
      </span>
      <span>
        <span className={`block text-[0.9375rem] font-semibold ${dark ? "text-white" : "text-text"}`}>{t.name}</span>
        <span className={`block text-[0.75rem] ${dark ? "text-white/60" : "text-faint"}`}>{t.role}</span>
      </span>
    </figcaption>
  );
}

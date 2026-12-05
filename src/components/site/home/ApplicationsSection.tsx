import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { SafeImage } from "@/components/ui/SafeImage";
import { Reveal } from "@/components/motion/Reveal";
import { cn } from "@/lib/utils";
import { SPACES } from "@/lib/spaces";

/**
 * Shop by space, as a staggered editorial row: the bathroom leads large,
 * the others step down in alternating offsets with their captions set
 * outside the photograph, so the row reads as a spread rather than a strip
 * of identical cards.
 */
export function ApplicationsSection() {
  const [lead, ...rest] = SPACES;

  return (
    <section className="bg-canvas py-20 lg:py-32">
      <Container size="wide">
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-6">
          <Reveal className="lg:col-span-5">
            <Link href={`/applications/${lead.slug}`} className="hover-zoom group block">
              <div className="relative aspect-[4/5] overflow-hidden rounded-[1.75rem] bg-stone-200">
                <SafeImage src={lead.image} alt={lead.title} fill sizes="(max-width:1024px) 100vw, 40vw" className="object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
                <div className="absolute inset-x-0 bottom-0 flex items-end justify-between p-7 text-white">
                  <div>
                    <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.2em] text-white/70">{lead.subtitle}</p>
                    <h3 className="mt-1 text-h3 text-white">{lead.title}</h3>
                  </div>
                  <span className="grid h-11 w-11 place-items-center rounded-full bg-surface text-text transition-transform duration-500 group-hover:rotate-45">
                    <ArrowUpRight className="h-4 w-4" />
                  </span>
                </div>
              </div>
            </Link>
          </Reveal>

          <div className="lg:col-span-7 lg:pl-8">
            <div className="mb-10 max-w-md lg:mb-14 lg:ml-auto lg:text-right">
              <p className="text-eyebrow mb-4 text-gold-ink">Shop by space</p>
              <h2 className="text-h2 text-text">
                Start with the <span className="serif-accent">room</span>, not the catalogue.
              </h2>
              <Link href="/applications" className="arrow-slide mt-6 inline-flex items-center gap-2 text-sm font-semibold text-text">
                All spaces <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <ul className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4 md:gap-x-5">
              {rest.map((s, i) => (
                <li key={s.slug} className={cn(i % 2 === 1 && "md:mt-16")}>
                  <Reveal delay={0.07 * i}>
                    <Link href={`/applications/${s.slug}`} className="hover-zoom group block">
                      <div className={cn("relative overflow-hidden rounded-2xl bg-stone-200", i % 2 === 0 ? "aspect-[3/4]" : "aspect-square")}>
                        <SafeImage src={s.image} alt={s.title} fill sizes="(max-width:768px) 50vw, 15vw" className="object-cover" />
                      </div>
                      <p className="mt-3 text-[0.9375rem] font-medium tracking-tight text-text">{s.title}</p>
                      <p className="text-[0.8125rem] text-faint">{s.subtitle}</p>
                    </Link>
                  </Reveal>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Container>
    </section>
  );
}

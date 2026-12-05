import Link from "next/link";
import { ArrowRight, Award, Crown, Factory, Truck } from "lucide-react";
import { Counter } from "@/components/motion/Counter";
import { Reveal, RevealItem, RevealStagger } from "@/components/motion/Reveal";
import { Container } from "@/components/ui/Container";
import { SafeImage } from "@/components/ui/SafeImage";

const pillars = [
  {
    icon: Factory,
    title: "State-of-the-Art Infrastructure",
    description: "Equipped with Italian Sacmi press lines and 1200°C continuous kilns for zero-warpage slab precision.",
  },
  {
    icon: Award,
    title: "International Quality Standards",
    description: "ISO 9001 certified vitrification ensuring <0.05% water absorption and R11 slip resistance.",
  },
  {
    icon: Crown,
    title: "Exclusive Designer Curation",
    description: "Handpicked Italian marble, Spanish ceramic motifs, and custom metallic PVD bathware.",
  },
  {
    icon: Truck,
    title: "Direct Depot Logistics",
    description: "Centralized warehouse reserves preventing job site delays and shade mismatch.",
  },
];

/**
 * The trade case, laid out unevenly: a sticky argument on the left, the
 * numbers as a bento on the right with the headline figure at photo scale,
 * then the four pillars as a numbered editorial list rather than icon cards.
 */
export function WhyChooseUs() {
  return (
    <section className="bg-secondary py-24 lg:py-32">
      <Container size="wide">
        <div className="grid gap-12 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-4">
            <Reveal className="lg:sticky lg:top-32">
              <p className="text-eyebrow mb-5 text-gold-ink">Uncompromising quality</p>
              <h2 className="text-h2 text-text">
                Why architects &amp; developers <span className="serif-accent">choose Prestige.</span>
              </h2>
              <p className="text-lead mt-6 max-w-md">
                Combining Italian surface technology, stringent quality assurance, and a reliable depot network.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  href="/become-dealer"
                  className="arrow-slide inline-flex h-12 items-center gap-2 rounded-full bg-text px-6 text-sm font-semibold text-surface transition-colors hover:bg-graphite"
                >
                  Trade programme <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/about"
                  className="inline-flex h-12 items-center rounded-full border border-line-strong px-6 text-sm font-semibold text-text transition-colors hover:border-text"
                >
                  Our story
                </Link>
              </div>
            </Reveal>
          </div>

          <div className="lg:col-span-8">
            {/* Numbers */}
            <RevealStagger className="grid grid-cols-2 gap-3 md:grid-cols-6 md:grid-rows-[repeat(2,minmax(11rem,auto))] lg:gap-4" stagger={0.06}>
              <RevealItem className="col-span-2 md:col-span-4 md:row-span-2">
                <div className="relative flex h-full min-h-[20rem] flex-col justify-end overflow-hidden rounded-[1.75rem] bg-night p-7 text-white md:p-9">
                  <SafeImage src="/showrooms/showroom-08.webp" alt="" fill sizes="(max-width:768px) 100vw, 45vw" className="object-cover opacity-55" />
                  <div aria-hidden className="absolute inset-0 bg-[linear-gradient(0deg,rgb(0_0_0/0.7),transparent_70%)]" />
                  <div className="relative">
                    <p className="tabular text-[clamp(3.5rem,7vw,6rem)] font-semibold leading-none tracking-[-0.04em]">
                      <Counter value={2400} />
                      <span className="text-gold">+</span>
                    </p>
                    <p className="mt-3 text-lg font-semibold">Architectural Projects</p>
                    <p className="text-sm text-white/65">Villas, hotels &amp; commercial towers</p>
                  </div>
                </div>
              </RevealItem>
              <RevealItem className="md:col-span-2">
                <Stat value={18} suffix="+" label="Years of Craftsmanship" sub="Established leadership in luxury surfaces" />
              </RevealItem>
              <RevealItem className="md:col-span-2">
                <Stat value={35} suffix="+" label="Cities Served" sub="Karnataka, Kerala & Goa" tone="gold" />
              </RevealItem>
              <RevealItem className="md:col-span-3">
                <Stat value={120} suffix="+" label="Authorised Dealer Outlets" sub="Rapid fulfillment network" />
              </RevealItem>
              <RevealItem className="md:col-span-3">
                <Stat value={5} label="States Covered" sub="Direct depot logistics" />
              </RevealItem>
            </RevealStagger>

            {/* Pillars */}
            <ol className="mt-16 grid gap-x-12 md:grid-cols-2">
              {pillars.map((p, i) => {
                const Icon = p.icon;
                return (
                  <li key={p.title}>
                    <Reveal delay={0.05 * i} className="group flex gap-5 border-t border-line-strong py-7">
                      <span className="tabular w-8 shrink-0 pt-1 text-sm font-semibold text-faint">{String(i + 1).padStart(2, "0")}</span>
                      <div className="min-w-0 flex-1">
                        <h3 className="text-h4 text-text [text-wrap:pretty]">{p.title}</h3>
                        <p className="mt-2 text-[0.9375rem] leading-relaxed text-muted">{p.description}</p>
                      </div>
                      <Icon className="mt-1 h-5 w-5 shrink-0 text-gold-ink transition-transform duration-500 group-hover:-translate-y-0.5" strokeWidth={1.5} />
                    </Reveal>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      </Container>
    </section>
  );
}

function Stat({
  value,
  suffix = "",
  label,
  sub,
  tone = "light",
}: {
  value: number;
  suffix?: string;
  label: string;
  sub: string;
  tone?: "light" | "gold";
}) {
  return (
    <div
      className={
        tone === "gold"
          ? "flex h-full flex-col justify-between rounded-[1.5rem] bg-gold p-6 text-on-gold"
          : "flex h-full flex-col justify-between rounded-[1.5rem] bg-surface p-6 ring-1 ring-line transition-shadow duration-500 hover:shadow-lift"
      }
    >
      <p className="tabular text-[clamp(2.25rem,3.6vw,3rem)] font-semibold leading-none tracking-[-0.035em]">
        <Counter value={value} />
        {suffix && <span className={tone === "gold" ? "" : "text-gold-ink"}>{suffix}</span>}
      </p>
      <div className="mt-6">
        <p className="text-[0.9375rem] font-semibold">{label}</p>
        <p className={tone === "gold" ? "text-[0.8125rem] text-on-gold/70" : "text-[0.8125rem] text-faint"}>{sub}</p>
      </div>
    </div>
  );
}

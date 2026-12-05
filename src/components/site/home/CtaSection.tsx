import Link from "next/link";
import { ArrowRight, ArrowUpRight, Building2, Download, PhoneCall } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { SafeImage } from "@/components/ui/SafeImage";
import { Reveal } from "@/components/motion/Reveal";

/**
 * Closing call to action. The dealership route leads at photo scale; the
 * catalogue and specialist routes stack beside it at a quieter weight.
 */
export function CtaSection() {
  return (
    <section className="bg-surface py-24 lg:py-32">
      <Container size="wide">
        <div className="grid gap-5 lg:grid-cols-12 lg:gap-6">
          <Reveal className="lg:col-span-7">
            <Link
              href="/become-dealer"
              className="hover-zoom group relative flex h-full min-h-[30rem] flex-col justify-between overflow-hidden rounded-[1.75rem] bg-night p-8 text-white md:p-12"
            >
              <SafeImage src="/showrooms/showroom-15.webp" alt="" fill sizes="(max-width:1024px) 100vw, 55vw" className="object-cover opacity-45" />
              <div aria-hidden className="absolute inset-0 bg-[linear-gradient(0deg,rgb(0_0_0/0.75),transparent_65%)]" />
              <p className="relative flex items-center gap-3 text-[0.6875rem] font-semibold uppercase tracking-[0.28em] text-white/75">
                <span className="h-px w-8 bg-gold" /> Partner with Prestige
              </p>
              <div className="relative">
                <h2 className="text-h1 max-w-xl text-white">
                  Elevate your next <span className="serif-accent">architectural project.</span>
                </h2>
                <p className="mt-5 max-w-lg text-[0.9375rem] leading-relaxed text-white/70">
                  Whether you are expanding your retail dealership or specifying slabs for a landmark skyscraper, our technical sales team is ready.
                </p>
                <div className="mt-8 flex flex-col gap-4 border-t border-white/15 pt-6 sm:flex-row sm:items-center sm:justify-between">
                  <span className="flex items-center gap-3">
                    <Building2 className="h-5 w-5 text-gold" strokeWidth={1.5} />
                    <span>
                      <span className="block font-semibold">Become a Dealer</span>
                      <span className="block max-w-sm text-[0.8125rem] text-white/60">
                        Join our regional B2B retail network. Enjoy exclusive territorial protection, margin structures, and direct depot allocation.
                      </span>
                    </span>
                  </span>
                  <span className="arrow-slide inline-flex h-12 shrink-0 items-center gap-2 self-start rounded-full bg-gold px-6 text-sm font-semibold text-on-gold transition-colors group-hover:bg-white sm:self-auto">
                    Apply For Dealership <ArrowRight className="h-4 w-4" />
                  </span>
                </div>
              </div>
            </Link>
          </Reveal>

          <div className="grid gap-5 lg:col-span-5 lg:gap-6">
            <Reveal delay={0.08}>
              <RouteCard
                href="/catalogue"
                icon={<Download className="h-5 w-5" strokeWidth={1.5} />}
                title="Download Master Catalogue"
                body="Access high-resolution digital lookbooks, technical CAD spec sheets, and installation packing details."
                cta="Download PDF Catalogue"
                tone="gold"
              />
            </Reveal>
            <Reveal delay={0.16}>
              <RouteCard
                href="/contact"
                icon={<PhoneCall className="h-5 w-5" strokeWidth={1.5} />}
                title="Contact Technical Sales"
                body="Need custom sample swatches, instant project quotations, or technical advice for structural slab laying?"
                cta="Speak With Specialist"
              />
            </Reveal>
          </div>
        </div>
      </Container>
    </section>
  );
}

function RouteCard({
  href,
  icon,
  title,
  body,
  cta,
  tone = "light",
}: {
  href: string;
  icon: React.ReactNode;
  title: string;
  body: string;
  cta: string;
  tone?: "light" | "gold";
}) {
  return (
    <Link
      href={href}
      className={`group flex h-full flex-col justify-between rounded-[1.5rem] p-7 transition-all duration-500 md:p-8 ${
        tone === "gold" ? "bg-gold text-on-gold hover:shadow-lift" : "bg-secondary text-text ring-1 ring-line hover:bg-surface hover:shadow-lift"
      }`}
    >
      <div className="flex items-start justify-between gap-6">
        <span className={`flex h-11 w-11 items-center justify-center rounded-full ${tone === "gold" ? "bg-night text-gold" : "bg-surface text-gold-ink ring-1 ring-line"}`}>
          {icon}
        </span>
        <ArrowUpRight className="h-5 w-5 opacity-50 transition-all duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:opacity-100" />
      </div>
      <div className="mt-10">
        <h3 className="text-h4">{title}</h3>
        <p className={`mt-2 text-[0.9375rem] leading-relaxed ${tone === "gold" ? "text-on-gold/70" : "text-muted"}`}>{body}</p>
        <p className="mt-5 text-sm font-semibold underline decoration-1 underline-offset-4">{cta}</p>
      </div>
    </Link>
  );
}

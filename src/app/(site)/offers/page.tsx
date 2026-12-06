import type { Metadata } from "next";
import { PageHero } from "@/components/site/PageHero";
import { Container } from "@/components/ui/Container";
import { Reveal, RevealStagger, RevealItem } from "@/components/motion/Reveal";
import { ButtonLink } from "@/components/ui/Button";
import { ArrowUpRight, Award } from "lucide-react";
import { getActiveOffers } from "@/lib/offers";
import { siteUrl } from "@/lib/site-config";

// Admin saves refresh this page immediately; this is the fallback.
export const revalidate = 300;

export const metadata: Metadata = {
  title: "Offers",
  description:
    "Seasonal privileges and project-scale advantages at Prestige, Mangaluru — crafted for those building something exceptional.",
  alternates: { canonical: `${siteUrl}/offers` },
};

export default async function OffersPage() {
  const offers = await getActiveOffers();

  return (
    <>
      <PageHero
        eyebrow="Privileges"
        title="Quiet advantages, never discounts."
        description="Luxury isn't about slashing prices — it's about elevating what you receive. These privileges are updated seasonally."
      />
      <section className="bg-surface py-20 md:py-28">
        <Container size="wide">
          {offers.length === 0 ? (
            <Reveal>
              <div className="mx-auto max-w-xl rounded-3xl border hairline bg-surface p-10 text-center">
                <h2 className="text-2xl font-semibold tracking-tight text-ink">No offers running right now</h2>
                <p className="mt-4 leading-relaxed text-slate-warm">
                  New privileges are added through the year. Ask our team what&apos;s available at your nearest showroom.
                </p>
                <div className="mt-8 flex justify-center">
                  <ButtonLink href="/contact" variant="outline" size="md">
                    Talk to us
                    <ArrowUpRight className="h-4 w-4" />
                  </ButtonLink>
                </div>
              </div>
            </Reveal>
          ) : (
          <>
          {/* Flex rather than grid so a last row of one or two cards sits centred. */}
          <RevealStagger className="flex flex-wrap justify-center gap-6" stagger={0.12}>
            {offers.map((o) => (
              <RevealItem key={o.id} className="w-full md:w-[calc(50%-0.75rem)] lg:w-[calc(33.333%-1rem)]">
                <article className="flex h-full flex-col justify-between rounded-3xl border hairline bg-surface p-10 shadow-soft transition-all duration-700 hover:-translate-y-2 hover:shadow-float">
                  <div>
                    <span className="mb-6 inline-flex items-center gap-2 rounded-full bg-gold/10 px-4 py-1.5 text-xs font-semibold text-gold-deep">
                      <Award className="h-3.5 w-3.5" />
                      {o.tag}
                    </span>
                    <h2 className="text-2xl font-semibold tracking-tight text-ink">
                      {o.title}
                    </h2>
                    {o.body && <p className="mt-4 whitespace-pre-line leading-relaxed text-slate-warm">{o.body}</p>}
                  </div>
                  <div className="mt-8">
                    <ButtonLink href="/contact" variant="outline" size="md">
                      Claim Privilege
                      <ArrowUpRight className="h-4 w-4" />
                    </ButtonLink>
                  </div>
                </article>
              </RevealItem>
            ))}
          </RevealStagger>
          <Reveal delay={0.2}>
            <p className="mt-12 text-center text-sm text-stone-400">
              Privileges are subject to project qualification. Speak to a consultant for details.
            </p>
          </Reveal>
          </>
          )}
        </Container>
      </section>
    </>
  );
}

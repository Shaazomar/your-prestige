import Link from "next/link";
import { ArrowRight, ArrowUpRight, CalendarCheck, Clock, MapPin, Navigation, Phone, Star } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { SafeImage } from "@/components/ui/SafeImage";
import { Reveal } from "@/components/motion/Reveal";
import { directionsHref, getShowrooms, showroomCities, type ShowroomView } from "@/lib/showrooms";
import { telHref } from "@/lib/business";

/**
 * Homepage showrooms — the primary conversion surface. The flagship gets a
 * feature-scale card with every action (directions, call, book); the other
 * branches sit beside it as a compact list so all of them are visible at
 * once. Nearest-branch detection lives on /showrooms, linked from here.
 */
export async function ShowroomsSection() {
  const showrooms = await getShowrooms();
  if (showrooms.length === 0) return null;
  const cities = showroomCities(showrooms);
  const lead = showrooms.find((s) => s.isFlagship) ?? showrooms[0];
  const others = showrooms.filter((s) => s.id !== lead.id);

  return (
    <section className="bg-surface py-24 lg:py-32">
      <Container size="wide">
        <div className="mb-12 grid gap-6 lg:mb-16 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <p className="text-eyebrow mb-5 text-gold-ink">Visit our showrooms · {cities.join(" · ")}</p>
            <h2 className="text-h2 text-text">
              {showrooms.length === 5 ? "Five" : showrooms.length} floors <span className="serif-accent">worth walking.</span>
            </h2>
          </div>
          <div className="lg:col-span-5">
            <p className="text-lead">
              Photographs flatten a finish. Stand in front of it, run a hand across it, see it under real light — then decide.
            </p>
            <Link href="/showrooms" className="arrow-slide mt-5 inline-flex items-center gap-2 text-sm font-semibold text-text">
              All {showrooms.length} showrooms &amp; nearest to you <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:gap-6">
          <Reveal className="lg:col-span-7">
            <FlagshipCard s={lead} />
          </Reveal>

          <ul className="flex flex-col gap-3 lg:col-span-5">
            {others.map((s, i) => (
              <li key={s.id} className="flex-1">
                <Reveal delay={0.06 * i} className="h-full">
                  <BranchRow s={s} />
                </Reveal>
              </li>
            ))}
            <li>
              <Link
                href="/book-visit"
                className="group flex items-center justify-between gap-4 rounded-[1.25rem] bg-gold px-6 py-5 text-on-gold transition-colors hover:bg-text hover:text-surface"
              >
                <span>
                  <span className="block text-[0.9375rem] font-semibold">Book a guided visit</span>
                  <span className="block text-[0.8125rem] opacity-70">A consultant, samples ready, no waiting.</span>
                </span>
                <CalendarCheck className="h-5 w-5 shrink-0" />
              </Link>
            </li>
          </ul>
        </div>
      </Container>
    </section>
  );
}

function FlagshipCard({ s }: { s: ShowroomView }) {
  return (
    <article className="group relative flex h-full min-h-[34rem] flex-col justify-end overflow-hidden rounded-[1.75rem] bg-night text-white">
      {s.heroImage && (
        <SafeImage
          src={s.heroImage}
          alt={`${s.name} showroom interior`}
          fill
          sizes="(max-width:1024px) 100vw, 55vw"
          className="object-cover transition-transform duration-[1.4s] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
        />
      )}
      <div aria-hidden className="absolute inset-0 bg-[linear-gradient(0deg,rgb(0_0_0/0.82)_0%,rgb(0_0_0/0.35)_45%,transparent_75%)]" />

      <div className="absolute left-6 top-6 flex gap-2">
        {s.isFlagship && (
          <span className="rounded-full bg-gold px-3 py-1 text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-on-gold">Flagship</span>
        )}
        {s.googleRating && (
          <span className="inline-flex items-center gap-1 rounded-full bg-surface px-3 py-1 text-[0.75rem] font-semibold text-text">
            <Star className="h-3.5 w-3.5 fill-gold text-gold" /> {s.googleRating.toFixed(1)}
            {s.googleReviewCount > 0 && <span className="font-normal text-faint">({s.googleReviewCount})</span>}
          </span>
        )}
      </div>

      <div className="relative p-6 md:p-9">
        <p className="flex items-center gap-1.5 text-[0.8125rem] text-white/70">
          <MapPin className="h-3.5 w-3.5" /> {[s.locality, s.city].filter(Boolean).join(", ")}
        </p>
        <h3 className="mt-2 text-h3 text-white">
          <Link href={`/showrooms/${s.slug}`} className="after:absolute after:inset-0">{s.name}</Link>
        </h3>
        {s.subtitle && <p className="mt-1 max-w-md text-[0.9375rem] text-white/70">{s.subtitle}</p>}
        <p className="mt-4 flex items-center gap-1.5 text-[0.8125rem] text-white/60">
          <Clock className="h-3.5 w-3.5" /> {s.hoursWeekdays}
        </p>
        {/* Actions sit above the stretched link. */}
        <div className="relative z-10 mt-6 flex flex-wrap gap-2">
          <a
            href={directionsHref(s)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-11 items-center gap-2 rounded-full bg-surface px-5 text-sm font-semibold text-text transition-colors hover:bg-gold"
          >
            <Navigation className="h-4 w-4" /> Directions
          </a>
          <a
            href={telHref(s.phone)}
            className="inline-flex h-11 items-center gap-2 rounded-full border border-white/35 px-5 text-sm font-semibold text-white transition-colors hover:border-white"
          >
            <Phone className="h-4 w-4" /> Call
          </a>
          <Link
            href={`/book-visit?showroom=${s.slug}`}
            className="inline-flex h-11 items-center gap-2 rounded-full border border-white/35 px-5 text-sm font-semibold text-white transition-colors hover:border-white"
          >
            <CalendarCheck className="h-4 w-4" /> Book a visit
          </Link>
        </div>
      </div>
    </article>
  );
}

function BranchRow({ s }: { s: ShowroomView }) {
  return (
    <article className="group relative flex h-full items-center gap-4 rounded-[1.25rem] bg-secondary p-3 pr-5 transition-colors hover:bg-stone-100">
      <span className="relative h-20 w-24 shrink-0 overflow-hidden rounded-xl bg-stone-200">
        {s.heroImage && (
          <SafeImage src={s.heroImage} alt="" fill sizes="96px" className="object-cover transition-transform duration-700 group-hover:scale-110" />
        )}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[0.75rem] text-faint">{[s.locality, s.city].filter(Boolean).join(", ")}</p>
        <h3 className="truncate text-[1.0625rem] font-semibold text-text">
          <Link href={`/showrooms/${s.slug}`} className="after:absolute after:inset-0">{s.name}</Link>
        </h3>
        <p className="mt-0.5 truncate text-[0.75rem] text-faint">{s.hoursWeekdays}</p>
      </div>
      <a
        href={directionsHref(s)}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Directions to ${s.name}`}
        className="relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface text-text ring-1 ring-line transition-colors hover:bg-text hover:text-surface"
      >
        <ArrowUpRight className="h-4 w-4" />
      </a>
    </article>
  );
}

import Link from "next/link";
import { isLinkVisible } from "@/lib/nav-visibility";
import { ArrowUpRight, CalendarCheck, Download, Mail, MapPin, MessageCircle, Phone, Ruler } from "lucide-react";
import { InstagramIcon, FacebookIcon, ThreadsIcon } from "@/components/ui/BrandIcons";
import { footerNav, type NavLink } from "@/lib/site-config";
import { Logo } from "@/components/brand/Logo";
import { getBusiness, telHref, waHref } from "@/lib/business";
import { NewsletterForm } from "./NewsletterForm";
import { getStorefront } from "@/lib/storefront";
import { SPACES } from "@/lib/spaces";
import { getShowrooms } from "@/lib/showrooms";

/**
 * Footer, top to bottom:
 *  1. a service strip of the four things people come to the bottom of a
 *     page to do (visit, quote, catalogue, chat) — retail-footer convention;
 *  2. a closing statement beside the newsletter;
 *  3. the full directory: shop, brands, spaces, company and every showroom;
 *  4. legal baseline and the wordmark sign-off.
 *
 * The one near-black band on a light site: it gives every page a floor.
 */
export async function Footer() {
  const [business, storefront, showrooms] = await Promise.all([getBusiness(), getStorefront(), getShowrooms()]);
  const bath = storefront.sections.find((x) => x.slug === "bathware");
  const shopLinks: NavLink[] = [
    ...(bath?.categories.slice(0, 6).map((c) => ({ label: c.name, href: c.href })) ?? []),
    { label: "Tiles", href: "/tiles" },
    ...footerNav.explore.filter((l) => isLinkVisible(l.href, storefront)),
  ];
  const brandLinks: NavLink[] = [
    ...storefront.brands.map((b) => ({ label: b.name, href: b.href })),
    { label: "All brands", href: "/brands" },
  ];
  const spaceLinks: NavLink[] = SPACES.map((s) => ({ label: s.title, href: `/applications/${s.slug}` }));
  const companyLinks: NavLink[] = [...footerNav.company, { label: "Testimonials", href: "/testimonials" }, { label: "Journal", href: "/blog" }].filter((l) => isLinkVisible(l.href, storefront));

  const socials = [
    { Icon: InstagramIcon, href: business.instagram, label: "Instagram" },
    { Icon: FacebookIcon, href: business.facebook, label: "Facebook" },
    { Icon: ThreadsIcon, href: business.threads, label: "Threads" },
  ].filter((s) => s.href);

  const services = [
    { Icon: CalendarCheck, title: "Book a showroom visit", body: "A consultant and samples ready", href: "/book-visit", external: false },
    { Icon: Ruler, title: "Get a project quote", body: "Quantities, finishes, delivery", href: "/contact", external: false },
    { Icon: Download, title: "Download catalogues", body: "Brand lookbooks & spec sheets", href: "/catalogue", external: false },
    business.whatsapp
      ? { Icon: MessageCircle, title: "Chat on WhatsApp", body: "Replies during showroom hours", href: waHref(business.whatsapp), external: true }
      : { Icon: Phone, title: "Call us", body: business.phone, href: telHref(business.phone), external: false },
  ];

  return (
    <footer className="bg-night text-white">
      {/* 1 · Service strip */}
      <div className="border-b border-white/10">
        <ul className="mx-auto grid w-full max-w-[110rem] grid-cols-1 px-6 sm:grid-cols-2 sm:px-8 lg:grid-cols-4 lg:px-14">
          {services.map(({ Icon, title, body, href, external }, i) => (
            <li key={title} className={i > 0 ? "border-t border-white/10 sm:border-t-0 lg:border-l lg:border-white/10" : ""}>
              <Link
                href={href}
                {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                className={`group flex items-center gap-4 py-6 ${i > 0 ? "lg:pl-8" : ""} ${i % 2 === 1 ? "sm:pl-8 lg:pl-8" : ""}`}
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/[0.06] text-gold transition-colors duration-300 group-hover:bg-gold group-hover:text-on-gold">
                  <Icon className="h-5 w-5" strokeWidth={1.5} />
                </span>
                <span className="min-w-0">
                  <span className="block text-[0.9375rem] font-semibold">{title}</span>
                  <span className="block truncate text-[0.8125rem] text-white/50">{body}</span>
                </span>
                <ArrowUpRight className="ml-auto h-4 w-4 shrink-0 text-white/30 transition-all duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-white" />
              </Link>
            </li>
          ))}
        </ul>
      </div>

      <div className="mx-auto w-full max-w-[110rem] px-6 sm:px-8 lg:px-14">
        {/* 2 · Statement + newsletter */}
        <div className="grid gap-10 border-b border-white/10 py-16 lg:grid-cols-12 lg:items-end lg:py-20">
          <div className="lg:col-span-7">
            <Logo size="md" tone="light" withTagline />
            <p className="mt-8 max-w-2xl text-h2 text-white">
              Come and see it <span className="serif-accent text-gold">in person.</span>
            </p>
            <p className="mt-4 max-w-md text-[0.9375rem] leading-relaxed text-white/55">{business.tagline}</p>
          </div>
          <div className="lg:col-span-5">
            <h2 className="mb-2 text-[0.9375rem] font-semibold">New collections, first.</h2>
            <p className="mb-5 text-[0.8125rem] text-white/50">Launches, showroom events and trade offers — once a month, no noise.</p>
            <NewsletterForm />
          </div>
        </div>

        {/* 3 · Directory */}
        <div className="grid grid-cols-2 gap-x-8 gap-y-12 py-14 sm:grid-cols-3 lg:grid-cols-12 lg:gap-x-10 lg:py-16">
          <FooterColumn title="Shop" links={shopLinks} className="lg:col-span-2" />
          <FooterColumn title="Brands" links={brandLinks} className="lg:col-span-2" />
          <FooterColumn title="Spaces" links={spaceLinks} className="lg:col-span-2" />
          <FooterColumn title="Company" links={companyLinks} className="lg:col-span-2" />

          <div className="col-span-2 sm:col-span-2 lg:col-span-4">
            <h2 className="mb-5 text-[0.6875rem] font-semibold uppercase tracking-[0.2em] text-white/40">Showrooms</h2>
            {showrooms.length > 0 ? (
              <ul className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
                {showrooms.map((s) => (
                  <li key={s.id}>
                    <Link href={`/showrooms/${s.slug}`} className="group block">
                      <span className="block text-sm font-semibold text-white/85 transition-colors group-hover:text-gold">{s.name}</span>
                      <span className="block text-[0.8125rem] text-white/45">{[s.locality, s.city].filter(Boolean).join(", ")}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <a href={business.mapUrl} target="_blank" rel="noopener noreferrer" className="flex gap-3 text-sm text-white/65 hover:text-gold">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{business.address}</span>
              </a>
            )}
            <ul className="mt-8 space-y-3 border-t border-white/10 pt-6 text-sm">
              <li>
                <a href={telHref(business.phone)} className="flex items-center gap-3 text-white/65 transition-colors hover:text-gold">
                  <Phone className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {business.phone}
                </a>
              </li>
              {business.email && (
                <li>
                  <a href={`mailto:${business.email}`} className="flex items-center gap-3 text-white/65 transition-colors hover:text-gold">
                    <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
                    {business.email}
                  </a>
                </li>
              )}
            </ul>
          </div>
        </div>

        {/* 4 · Baseline */}
        <div className="flex flex-col gap-6 border-t border-white/10 py-8 md:flex-row md:items-center md:justify-between">
          <p className="text-sm text-white/40">
            © {new Date().getFullYear()} {business.legalName}. All rights reserved.
          </p>
          <div className="flex items-center gap-6">
            {footerNav.legal.map((l) => (
              <Link key={l.href} href={l.href} className="text-sm text-white/40 transition-colors hover:text-gold">
                {l.label}
              </Link>
            ))}
            {socials.length > 0 && (
              <div className="ml-2 flex items-center gap-2">
                {socials.map(({ Icon, href, label }) => (
                  <a
                    key={label}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={label}
                    className="flex h-9 w-9 items-center justify-center rounded-full bg-white/[0.06] text-white/60 transition-colors hover:bg-gold hover:text-on-gold"
                  >
                    <Icon className="h-4 w-4" />
                  </a>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Sign-off wordmark */}
      <div aria-hidden="true" className="select-none overflow-hidden border-t border-white/10 px-6 pb-6 pt-4 sm:px-8 lg:px-14">
        <span className="block whitespace-nowrap text-center text-[clamp(3.5rem,15.5vw,15rem)] font-semibold uppercase leading-[0.9] tracking-[-0.03em] text-white/90">
          Prestige
        </span>
      </div>
    </footer>
  );
}

function FooterColumn({ title, links, className }: { title: string; links: readonly NavLink[]; className?: string }) {
  return (
    <div className={className}>
      <h2 className="mb-5 text-[0.6875rem] font-semibold uppercase tracking-[0.2em] text-white/40">{title}</h2>
      <ul className="space-y-3">
        {links.map((l) => (
          <li key={l.href}>
            <Link href={l.href} className="text-sm text-white/65 transition-colors hover:text-gold">
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

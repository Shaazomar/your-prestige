"use client";

import { isLinkVisible } from "@/lib/nav-visibility";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Search, Menu as MenuIcon, ShoppingBag, Heart, Phone, MapPin, ChevronDown } from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { cn } from "@/lib/utils";
import { telHref } from "@/lib/business";
import { useEnquiryList } from "@/lib/enquiry-store";
import type { StorefrontData } from "@/lib/storefront";
import { GlobalSearchModal } from "./GlobalSearchModal";
import { WishlistDrawer } from "./WishlistDrawer";
import { CompareDrawer } from "./CompareDrawer";
import { QuoteModal } from "./QuoteModal";
import { EnquiryListDrawer } from "./EnquiryListDrawer";
import { MegaPanel, NAV_ITEMS, type NavKey } from "./nav/MegaPanels";
import { MobileNav } from "./nav/MobileNav";
import { ThemeToggle } from "@/theme/ThemeToggle";

export interface HeaderBusiness {
  name: string;
  phone: string;
  address: string;
  whatsapp?: string;
  instagram?: string;
  facebook?: string;
  threads?: string;
}

interface HeaderProps {
  /** Contact + social details, resolved from the CMS by the site layout. */
  business: HeaderBusiness;
  /** Live categories, brands and counts for the mega menus. */
  nav: StorefrontData;
}

const EASE = [0.22, 1, 0.36, 1] as const;

/**
 * Storefront header, in the manner of a large electronics retailer's nav:
 * a quiet utility strip, then a solid bar whose top-level items each open a
 * full-width panel of categories, brands and a featured promotion.
 *
 * Panels open on hover with a short intent delay (so sweeping the pointer
 * across the bar doesn't flash every panel), and on click/Enter for touch
 * and keyboard users. Escape, route changes and leaving the header close
 * them. Below `lg` the bar collapses to a drill-down drawer.
 */
export function Header({ business, nav }: HeaderProps) {
  const [scrolled, setScrolled] = useState(false);
  const [active, setActive] = useState<NavKey | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [wishlistOpen, setWishlistOpen] = useState(false);
  const [quoteOpen, setQuoteOpen] = useState(false);
  const [enquiryOpen, setEnquiryOpen] = useState(false);

  const { itemCount } = useEnquiryList();
  const pathname = usePathname();
  const openTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Next keeps the header mounted across navigations — dismiss overlays.
  useEffect(() => {
    setActive(null);
    setMobileOpen(false);
    setSearchOpen(false);
  }, [pathname]);

  // ⌘K / Ctrl+K opens search; Escape closes an open panel.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setSearchOpen(true);
      }
      if (e.key === "Escape") setActive(null);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const clearTimers = () => {
    if (openTimer.current) clearTimeout(openTimer.current);
    if (closeTimer.current) clearTimeout(closeTimer.current);
  };

  const hoverOpen = useCallback(
    (key: NavKey) => {
      clearTimers();
      // Already showing a panel → switch instantly; otherwise wait for intent.
      openTimer.current = setTimeout(() => setActive(key), active ? 0 : 110);
    },
    [active]
  );

  const scheduleClose = () => {
    clearTimers();
    closeTimer.current = setTimeout(() => setActive(null), 160);
  };

  const isActiveRoute = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <>
      <header
        className="fixed inset-x-0 top-0 z-50"
        onMouseLeave={scheduleClose}
        onMouseEnter={() => closeTimer.current && clearTimeout(closeTimer.current)}
      >
        {/* ——— Utility strip ——— */}
        <div
          className={cn(
            "hidden overflow-hidden border-b border-line bg-secondary transition-[height,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] lg:block",
            scrolled ? "h-0 opacity-0" : "h-9 opacity-100"
          )}
        >
          <div className="mx-auto flex h-9 w-full max-w-[110rem] items-center justify-between px-12 text-[0.75rem] text-muted xl:px-16 2xl:px-20">
            <Link href="/showrooms" className="inline-flex items-center gap-1.5 transition-colors hover:text-text">
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
              Showrooms across Mangaluru, Puttur &amp; Moodbidri
            </Link>
            <nav aria-label="Utility" className="flex items-center gap-6">
              <Link href="/offers" className="transition-colors hover:text-text">Offers</Link>
              <Link href="/book-visit" className="transition-colors hover:text-text">Book a visit</Link>
              <Link href="/become-dealer" className="transition-colors hover:text-text">For trade</Link>
              <Link href="/contact" className="transition-colors hover:text-text">Help &amp; contact</Link>
              {business.phone && (
                <a href={telHref(business.phone)} className="inline-flex items-center gap-1.5 font-medium text-text">
                  <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                  {business.phone}
                </a>
              )}
            </nav>
          </div>
        </div>

        {/* ——— Main bar ——— */}
        <div
          className={cn(
            "relative border-b bg-surface transition-shadow duration-500",
            active || scrolled ? "border-line shadow-[0_1px_0_rgb(24_24_18/0.04),0_8px_24px_rgb(24_24_18/0.05)]" : "border-line"
          )}
        >
          <div className="mx-auto flex h-16 w-full max-w-[110rem] items-center gap-6 px-5 max-[359px]:gap-2 max-[359px]:px-3 sm:px-8 lg:h-[4.25rem] lg:px-12 xl:px-16 2xl:px-20">
            <Link href="/" className="shrink-0" aria-label={`${business.name} — Home`}>
              <Logo size="sm" tone="dark" hideSub withTagline />
            </Link>

            <nav className="hidden h-full flex-1 items-stretch justify-center xl:flex" aria-label="Primary">
              <ul className="flex h-full items-stretch gap-1 xl:gap-2">
                {NAV_ITEMS.filter((item) => isLinkVisible(item.href, nav)).map((item) => {
                  const open = active === item.key;
                  const current = isActiveRoute(item.href);
                  const common = cn(
                    "relative flex h-full items-center gap-1 whitespace-nowrap px-3 text-[0.875rem] font-medium tracking-tight transition-colors duration-300 xl:px-4",
                    open || current ? "text-text" : "text-muted hover:text-text"
                  );
                  const underline = (
                    <span
                      aria-hidden="true"
                      className={cn(
                        "absolute inset-x-3 bottom-0 h-[2px] origin-center bg-text transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] xl:inset-x-4",
                        open || current ? "scale-x-100" : "scale-x-0"
                      )}
                    />
                  );
                  return (
                    <li key={item.key} className="flex h-full" onMouseEnter={() => (item.panel ? hoverOpen(item.key) : scheduleClose())}>
                      {item.panel ? (
                        <Link
                          href={item.href}
                          className={common}
                          aria-expanded={open}
                          aria-haspopup="true"
                          onClick={(e) => {
                            // First tap on touch opens the panel; the second follows the link.
                            if (!open && window.matchMedia("(hover: none)").matches) {
                              e.preventDefault();
                              setActive(item.key);
                            }
                          }}
                          onKeyDown={(e) => {
                            if (e.key === "ArrowDown" || e.key === " ") {
                              e.preventDefault();
                              setActive(open ? null : item.key);
                            }
                          }}
                        >
                          {item.label}
                          <ChevronDown
                            className={cn("h-3.5 w-3.5 opacity-50 transition-transform duration-300", open && "rotate-180")}
                            aria-hidden="true"
                          />
                          {underline}
                        </Link>
                      ) : (
                        <Link href={item.href} className={common} aria-current={current ? "page" : undefined}>
                          {item.label}
                          {underline}
                        </Link>
                      )}
                    </li>
                  );
                })}
              </ul>
            </nav>

            <div className="ml-auto flex shrink-0 items-center gap-1 xl:ml-0">
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                className="hidden h-10 items-center gap-2 rounded-full border border-line bg-secondary pl-3.5 pr-2 text-[0.8125rem] text-faint transition-colors duration-300 hover:border-line-strong hover:text-muted 2xl:inline-flex"
              >
                <Search className="h-4 w-4" aria-hidden="true" />
                <span className="w-36 text-left">Search products, codes</span>
                <kbd className="rounded-md border border-line bg-surface px-1.5 py-0.5 text-[0.625rem] text-faint">⌘K</kbd>
              </button>
              <IconButton label="Search" onClick={() => setSearchOpen(true)} className="2xl:hidden">
                <Search className="h-[1.15rem] w-[1.15rem]" />
              </IconButton>
              <ThemeToggle className="max-[359px]:w-9" />
              <IconButton label="Saved items" onClick={() => setWishlistOpen(true)} className="hidden sm:grid">
                <Heart className="h-[1.15rem] w-[1.15rem]" />
              </IconButton>
              <IconButton label="Enquiry list" onClick={() => setEnquiryOpen(true)}>
                <ShoppingBag className="h-[1.15rem] w-[1.15rem]" />
                {itemCount > 0 && (
                  <span className="absolute right-1 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-text px-1 text-[10px] font-semibold text-surface">
                    {itemCount}
                  </span>
                )}
              </IconButton>
              <button
                type="button"
                onClick={() => setQuoteOpen(true)}
                className="ml-2 hidden h-10 items-center rounded-full bg-text px-5 text-[0.8125rem] font-semibold tracking-tight text-surface transition-colors duration-300 hover:bg-graphite md:inline-flex"
              >
                Get a quote
              </button>
              <IconButton
                label="Open menu"
                onClick={() => setMobileOpen(true)}
                className="xl:hidden"
                expanded={mobileOpen}
              >
                <MenuIcon className="h-5 w-5" />
              </IconButton>
            </div>
          </div>

          {/* ——— Mega panel ——— */}
          <AnimatePresence>
            {active && (
              <motion.div
                key="panel"
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6, transition: { duration: 0.18 } }}
                transition={{ duration: 0.3, ease: EASE }}
                className="absolute inset-x-0 top-full hidden border-b border-line bg-surface shadow-[0_24px_48px_-12px_rgb(24_24_18/0.14)] xl:block"
                data-lenis-prevent
              >
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={active}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.16 }}
                  >
                    <MegaPanel which={active} nav={nav} onNavigate={() => setActive(null)} onQuote={() => setQuoteOpen(true)} />
                  </motion.div>
                </AnimatePresence>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </header>

      {/* Page dim behind an open panel — also a click-away target. */}
      <AnimatePresence>
        {active && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="fixed inset-0 z-40 hidden bg-black/25 xl:block"
            onClick={() => setActive(null)}
            aria-hidden="true"
          />
        )}
      </AnimatePresence>

      <MobileNav
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        nav={nav}
        business={business}
        onOpenSearch={() => {
          setMobileOpen(false);
          setSearchOpen(true);
        }}
        onOpenQuote={() => {
          setMobileOpen(false);
          setQuoteOpen(true);
        }}
        onOpenWishlist={() => {
          setMobileOpen(false);
          setWishlistOpen(true);
        }}
      />

      <GlobalSearchModal isOpen={searchOpen} onClose={() => setSearchOpen(false)} />
      <WishlistDrawer
        isOpen={wishlistOpen}
        onClose={() => setWishlistOpen(false)}
        onOpenQuote={() => setQuoteOpen(true)}
      />
      <CompareDrawer />
      <QuoteModal isOpen={quoteOpen} onClose={() => setQuoteOpen(false)} />
      <EnquiryListDrawer
        isOpen={enquiryOpen}
        onClose={() => setEnquiryOpen(false)}
        whatsappNumber={business.whatsapp || ""}
      />
    </>
  );
}

function IconButton({
  label,
  onClick,
  children,
  className,
  expanded,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
  className?: string;
  expanded?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-expanded={expanded}
      className={cn(
        "relative grid h-10 w-10 place-items-center rounded-full text-text max-[359px]:w-9 transition-colors duration-300 hover:bg-secondary",
        className
      )}
    >
      {children}
    </button>
  );
}

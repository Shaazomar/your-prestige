import Image from "next/image";
import Link from "next/link";
import { Montserrat } from "next/font/google";
import { cn } from "@/lib/utils";

/**
 * Official Prestige brand lockup: monogram, divider, "prestige", and the
 * tagline centred beneath. The monogram is the supplied asset
 * (public/brand/mark.png); everything else is typeset so it stays crisp and
 * follows light and dark surfaces. All parts are sized in `em`, so one font
 * size scales the whole lockup without disturbing its proportions.
 */

const montserrat = Montserrat({ subsets: ["latin"], weight: ["400", "700"], display: "swap" });

export const BRAND = {
  name: "Prestige Tiles & Sanitary",
  tagline: "Designing Spaces, Crafting Elegance",
  markSrc: "/brand/mark.png",
  color: "#FFD900",
} as const;

const sizes = {
  xs: "text-[1rem]",
  sm: "text-[1.3rem] sm:text-[1.6rem]",
  md: "text-[2rem]",
  lg: "text-[2.5rem]",
  xl: "text-[2.6rem] sm:text-[3.75rem]",
} as const;

interface LogoProps {
  /** Rendered scale of the lockup */
  size?: keyof typeof sizes;
  /** "light" = light text for always-dark surfaces; "dark" follows the theme */
  tone?: "light" | "dark";
  /** The line beneath the lockup. Turn off where it would be too small to read. */
  tagline?: boolean;
  className?: string;
}

export function Logo({ size = "md", tone = "dark", tagline = true, className }: LogoProps) {
  return (
    <span
      role="img"
      aria-label={tagline ? `prestige — ${BRAND.tagline}` : "prestige"}
      className={cn(
        montserrat.className,
        "inline-flex select-none flex-col items-center whitespace-nowrap leading-none",
        tone === "light" ? "text-ivory" : "text-ink",
        sizes[size],
        className
      )}
    >
      <span aria-hidden="true" className="flex items-center">
        <Image src={BRAND.markSrc} alt="" width={629} height={539} priority className="h-auto w-[1.27em]" />
        <span className="ml-[0.2em] mr-[0.42em] h-[1.22em] w-[max(1px,0.03em)] bg-current opacity-80" />
        {/* Lifted slightly: the descender of "g" would otherwise make the word sit low. */}
        <span className="relative -top-[0.07em] font-bold tracking-[-0.005em]">
          prest
          {/* A dotless i with its own square dot, so the dot can be yellow. */}
          <span className="relative">
            ı
            <span className="absolute left-[calc(50%+0.01em)] top-[0.18em] h-[0.17em] w-[0.17em] -translate-x-1/2 bg-[#FFD900]" />
          </span>
          ge
        </span>
      </span>
      {tagline && (
        <span aria-hidden="true" className="mt-[0.2em] block text-[0.27em] font-normal uppercase tracking-[0.07em]">
          {BRAND.tagline}
        </span>
      )}
    </span>
  );
}

/** Logo wrapped in a link home — the standard header/footer usage. */
export function LogoLink({
  href = "/",
  ariaLabel = `${BRAND.name} — Home`,
  ...props
}: LogoProps & { href?: string; ariaLabel?: string }) {
  return (
    <Link href={href} aria-label={ariaLabel} className="inline-flex">
      <Logo {...props} />
    </Link>
  );
}

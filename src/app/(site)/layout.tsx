import type { ReactNode } from "react";
import type { Viewport } from "next";
import { THEME_COLORS } from "@/theme/config";
import { cookies, headers } from "next/headers";
import { SmoothScroll } from "@/components/motion/SmoothScroll";
import { PageTransition } from "@/components/motion/PageTransition";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { Analytics } from "@/components/site/Analytics";
import { FloatingActions } from "@/components/site/FloatingActions";
import { getChatSettings } from "@/lib/chat/settings";
import { WhatsAppGreetingSync } from "@/components/site/WhatsAppGreetingSync";
import { OrganizationJsonLd } from "@/components/site/JsonLd";
import { MaintenancePage } from "@/components/site/MaintenancePage";
import { QuickViewProvider } from "@/components/site/catalog/QuickViewProvider";
import { getMaintenanceState, getMaintenanceWhitelist, isValidBypassToken, MAINTENANCE_COOKIE } from "@/lib/maintenance";
import { getBusiness } from "@/lib/business";
import { getStorefront } from "@/lib/storefront";

export const viewport: Viewport = {
  colorScheme: "light dark",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: THEME_COLORS.light },
    { media: "(prefers-color-scheme: dark)", color: THEME_COLORS.dark },
  ],
};

export default async function SiteLayout({ children }: { children: ReactNode }) {
  const state = await getMaintenanceState();

  if (state.enabled) {
    const [cookieStore, headerStore] = await Promise.all([cookies(), headers()]);
    const hasBypass = isValidBypassToken(cookieStore.get(MAINTENANCE_COOKIE)?.value);

    if (!hasBypass) {
      const ip = headerStore.get("x-forwarded-for")?.split(",")[0]?.trim();
      const whitelist = await getMaintenanceWhitelist();
      const isWhitelisted = ip ? whitelist.includes(ip) : false;

      if (!isWhitelisted) {
        return (
          <div data-site>
            <MaintenancePage message={state.message} countdownUntil={state.countdownUntil} />
          </div>
        );
      }
    }
  }

  const [business, nav, chatSettings] = await Promise.all([getBusiness(), getStorefront(), getChatSettings()]);

  return (
    <div data-site>
      <SmoothScroll>
        <OrganizationJsonLd />
        <Analytics />
        <QuickViewProvider>
          <Header
            business={{
              name: business.name,
              phone: business.phone,
              address: business.address,
              whatsapp: business.whatsapp,
              instagram: business.instagram,
              facebook: business.facebook,
              threads: business.threads,
            }}
            nav={nav}
          />
          <main>
            <PageTransition>{children}</PageTransition>
          </main>
          <Footer />
          <WhatsAppGreetingSync greeting={business.whatsappGreeting} />
          <FloatingActions whatsapp={business.whatsapp} phone={business.phone} greeting={business.whatsappGreeting} chat={chatSettings} />
        </QuickViewProvider>
      </SmoothScroll>
    </div>
  );
}


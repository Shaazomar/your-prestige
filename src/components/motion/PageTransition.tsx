"use client";

import { useLenis } from "lenis/react";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, type ReactNode } from "react";

/**
 * Fades each new page in and opens it at the top. Enter-only on purpose:
 * holding the old page back for an exit animation delays mounting the new one,
 * which upsets Next's own scroll-to-top.
 */
export function PageTransition({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const lenis = useLenis();
  const shownPath = useRef(pathname);
  const isHistoryNavigation = useRef(false);

  useEffect(() => {
    // Only a Back/Forward that changes page counts; hash and filter changes don't.
    const onPopState = () => {
      isHistoryNavigation.current = window.location.pathname !== shownPath.current;
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  useLayoutEffect(() => {
    if (shownPath.current === pathname) return;
    shownPath.current = pathname;
    // Back/Forward keeps the visitor's place; a #hash link keeps its target.
    if (!isHistoryNavigation.current && !window.location.hash) {
      window.scrollTo(0, 0);
      // Cancels any momentum still running from the previous page.
      lenis?.scrollTo(0, { immediate: true, force: true });
    }
    isHistoryNavigation.current = false;
  }, [pathname, lenis]);

  return (
    <div key={pathname} className="animate-page-in">
      {children}
    </div>
  );
}

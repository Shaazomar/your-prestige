"use client";

import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";
import { getTheme, setTheme, subscribeTheme } from "./config";

/** Light/dark switch. The icon is chosen by CSS, so it is right before hydration. */
export function ThemeToggle({ className }: { className?: string }) {
  const theme = useSyncExternalStore(subscribeTheme, getTheme, () => "light" as const);
  const label = theme === "dark" ? "Switch to light mode" : "Switch to dark mode";

  return (
    <button
      type="button"
      onClick={() => setTheme(getTheme() === "dark" ? "light" : "dark")}
      aria-label={label}
      title={label}
      className={cn(
        "grid h-10 w-10 place-items-center rounded-full text-text transition-colors duration-300 hover:bg-secondary",
        className
      )}
    >
      <Moon className="h-[1.15rem] w-[1.15rem] dark:hidden" aria-hidden="true" />
      <Sun className="hidden h-[1.15rem] w-[1.15rem] dark:block" aria-hidden="true" />
    </button>
  );
}

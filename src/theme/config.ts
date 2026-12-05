/** Colour-mode settings and the few functions that read or change it. Colours live in theme.css. */

export type Theme = "light" | "dark";

const STORAGE_KEY = "prestige-theme";
const ATTRIBUTE = "data-theme";
const CHANGE_EVENT = "prestige-theme-change";

/** Browser address-bar colour per mode; match `--color-canvas` in theme.css. */
export const THEME_COLORS: Record<Theme, string> = { light: "#fafaf8", dark: "#121210" };

/**
 * Runs in <head> before first paint, so there is no flash of the wrong mode.
 * A saved choice wins; otherwise the device setting is followed.
 */
export const themeInitScript = `(function(){var t;try{t=localStorage.getItem("${STORAGE_KEY}")}catch(e){}if(t!=="light"&&t!=="dark"){t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}document.documentElement.setAttribute("${ATTRIBUTE}",t)})()`;

const savedTheme = (): Theme | null => {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return value === "light" || value === "dark" ? value : null;
  } catch {
    return null; // storage blocked
  }
};

function apply(theme: Theme) {
  document.documentElement.setAttribute(ATTRIBUTE, theme);
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export const getTheme = (): Theme => (document.documentElement.getAttribute(ATTRIBUTE) === "dark" ? "dark" : "light");

export function setTheme(theme: Theme) {
  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // The choice still applies for this visit.
  }
  apply(theme);
}

/** Notifies on any change: this tab, another tab, or the device setting. */
export function subscribeTheme(onChange: () => void) {
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  const sync = () => apply(savedTheme() ?? (media.matches ? "dark" : "light"));
  media.addEventListener("change", sync);
  window.addEventListener("storage", sync);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    media.removeEventListener("change", sync);
    window.removeEventListener("storage", sync);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

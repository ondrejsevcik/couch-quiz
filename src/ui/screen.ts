import { hyphenate } from "./labels.ts";

/** Matches the portrait-phone breakpoint in styles.css. */
export const narrowScreen: MediaQueryList = matchMedia("(max-width: 600px)");

// Soft hyphens only on narrow screens: WebKit breaks at them even with
// `hyphens: none`, which splits words that would fit on wider screens.
export const catLabel = (name: string): string => (narrowScreen.matches ? hyphenate(name) : name);

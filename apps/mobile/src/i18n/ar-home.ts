// NEEDS NATIVE REVIEW: authored by Claude, not yet confirmed by a
// native speaker. Western digits throughout.
import type { enHome } from "./en-home";
import type { Msg } from "./types";

/** Arabic strings for the home work; keys match en-home.ts. */
export const arHome: Record<keyof typeof enHome, Msg> = {
  "home.more": "المزيد",
  "tabs.home": "الرئيسية",
  "tabs.bar": "القائمة الرئيسية",
};

// NEEDS NATIVE REVIEW: authored by Claude, not yet confirmed by a
// native speaker. Western digits throughout.
import type { Msg } from "./types";

/** Arabic strings for the home work; keys match en-home.ts. */
export const arHome = {
  "home.more": "المزيد",
  "tabs.home": "الرئيسية",
  "tabs.bar": "القائمة الرئيسية",
} as const satisfies Record<string, Msg>;

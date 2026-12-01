import type { Msg } from "./types";

/** English strings for the home work (see docs/mobile/README.md). */
export const enHome = {
  "home.more": "More",
  "tabs.home": "Home",
  "tabs.bar": "Main menu",
} as const satisfies Record<string, Msg>;

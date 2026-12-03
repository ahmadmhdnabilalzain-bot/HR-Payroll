import launch from "../../launch.json";
import address from "../../origin.json";

/** The site's main address. origin.json is the one place it is written;
 * astro.config.mjs and the tests read the same file. */
export const ORIGIN: string = address.origin;

/** One switch for launch: set "launched" to true in launch.json. */
export const LAUNCHED: boolean = launch.launched;

export type PageId = "home" | "privacy" | "terms";

/** Each page's path in English and in Arabic. */
export const PATHS: Record<PageId, { en: string; ar: string }> = {
  home: { en: "/", ar: "/ar/" },
  privacy: { en: "/privacy/", ar: "/ar/privacy/" },
  terms: { en: "/terms/", ar: "/ar/terms/" },
};

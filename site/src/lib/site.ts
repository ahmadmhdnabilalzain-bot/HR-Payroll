import launch from "../../launch.json";

export const ORIGIN = "https://mubinflow.com";

/** One switch for launch: set "launched" to true in launch.json. */
export const LAUNCHED: boolean = launch.launched;

export type PageId = "home" | "privacy" | "terms";

/** Each page's path in English and in Arabic. */
export const PATHS: Record<PageId, { en: string; ar: string }> = {
  home: { en: "/", ar: "/ar/" },
  privacy: { en: "/privacy/", ar: "/ar/privacy/" },
  terms: { en: "/terms/", ar: "/ar/terms/" },
};

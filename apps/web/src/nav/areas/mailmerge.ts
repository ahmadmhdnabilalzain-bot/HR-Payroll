// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Area } from "../types";

const HR_GM = ["hr", "gm"] as const;
const at = (...rest: string[]) => ({ section: "mailmerge" as const, rest });

/**
 * Mail merge and the letter library (LEDGER 24cv, gap 36), beside the
 * Letters area. HR and the General manager only: the merge reads pay.
 */
export const AREAS: readonly Area[] = [
  { id: "people.letter-library", section: "people", group: "requests",
    label: { en: "Letter library", ar: "مكتبة الخطابات" },
    status: "live", archetype: "custom", roles: HR_GM, route: at(),
    keywords: "mail merge template library letter offer contract " +
      "warning certificate bulk generate fields sample" },
  { id: "people.letter-batches", section: "people", group: "requests",
    label: { en: "Letter batches", ar: "دفعات الخطابات" },
    status: "live", archetype: "LF", roles: HR_GM, route: at("batches"),
    keywords: "mail merge batch bulk letters generated results failed" },
];

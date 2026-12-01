import { count, type Explanation } from "../components/explain";
import type { T } from "../i18n/t";

/**
 * "Why this figure" for every count on the location pages. Each one
 * is a working that adds up (the explain panel's sum check), in the
 * reader's language. Counts only: no pay is worked out from them.
 */
const n = (v: number) => count(v, String(v));

/** A day's points: inside plus outside. */
export function pointsExplain(t: T, who: string, date: string,
  c: { inside: number; outside: number; total: number }): Explanation {
  return { id: `locationtrail:points:${who}:${date}`,
    title: t("locationtrail.exPointsTitle"), subject: `${who}, ${date}`,
    summary: t("locationtrail.exPointsSummary"),
    result: { label: t("locationtrail.exTotal"), value: n(c.total) },
    inputs: [{ label: t("locationtrail.exTotal"), value: n(c.total),
      from: t("locationtrail.exFrom") }],
    rules: [{ text: t("locationtrail.exRule"), status: "convention",
      statusLabel: null,
      citation: t("locationtrail.exCitation") }],
    steps: [
      { text: t("locationtrail.exInside"), value: n(c.inside), op: "add" },
      { text: t("locationtrail.exOutside"), value: n(c.outside),
        op: "add" },
      { text: t("locationtrail.exTotal"), value: n(c.total), op: "total" },
    ],
    notComputed: [t("locationtrail.exNot")],
    scope: t("locationtrail.exScope") };
}

/** Points stored: sampled, less deleted by the retention limit. */
export function storedExplain(t: T, c: { sampled: number;
  deleted: number }): Explanation {
  const stored = c.sampled - c.deleted;
  return { id: "locationtrail:stored",
    title: t("locationtrail.exStoredTitle"),
    subject: t("locationtrail.title"),
    summary: t("locationtrail.exStoredSummary"),
    result: { label: t("locationtrail.storedLabel"), value: n(stored) },
    inputs: [{ label: t("locationtrail.exSampled"), value: n(c.sampled),
      from: t("locationtrail.exStoredFrom") }],
    rules: [{ text: t("locationtrail.exStoredRule"), status: "convention",
      statusLabel: null,
      citation: t("locationtrail.exCitation") }],
    steps: [
      { text: t("locationtrail.exSampled"), value: n(c.sampled),
        op: "add" },
      { text: t("locationtrail.exDeleted"), value: n(c.deleted),
        op: "less" },
      { text: t("locationtrail.storedLabel"), value: n(stored),
        op: "total" },
    ],
    notComputed: [t("locationtrail.exNot")],
    scope: t("locationtrail.exScope") };
}

/** What "delete samples older than" would remove. */
export function purgeExplain(t: T, c: { stored: number; removed: number;
  cutoff: string }): Explanation {
  const kept = c.stored - c.removed;
  return { id: "locationtrail:purge",
    title: t("locationtrail.exPurgeTitle"),
    subject: t("locationtrail.title"),
    summary: t("locationtrail.exPurgeSummary"),
    result: { label: t("locationtrail.exRemove"), value: n(c.removed) },
    inputs: [{ label: t("locationtrail.storedLabel"), value: n(c.stored),
      from: t("locationtrail.exStoredFrom") }],
    rules: [{ text: t("locationtrail.exStoredRule"), status: "convention",
      statusLabel: null,
      citation: t("locationtrail.exCitation") }],
    steps: [
      { text: t("locationtrail.storedLabel"), value: n(c.stored),
        op: "add" },
      { text: t("locationtrail.exKept", { date: c.cutoff }),
        value: n(kept), op: "less" },
      { text: t("locationtrail.exRemove"), value: n(c.removed),
        op: "total" },
    ],
    notComputed: [], scope: t("locationtrail.exScope") };
}

/** People agreed: everyone who decided, less those who withdrew. */
export function agreedExplain(t: T, c: { decided: number;
  withdrawn: number; agreed: number }): Explanation {
  return { id: "locationtrail:agreed",
    title: t("locationtrail.exAgreedTitle"),
    subject: t("locationtrail.title"),
    summary: t("locationtrail.exAgreedSummary"),
    result: { label: t("locationtrail.agreedLabel"), value: n(c.agreed) },
    inputs: [{ label: t("locationtrail.exDecided"), value: n(c.decided),
      from: t("locationtrail.exStoredFrom") }],
    rules: [{ text: t("locationtrail.exAgreedRule"), status: "convention",
      statusLabel: null,
      citation: t("locationtrail.exCitation") }],
    steps: [
      { text: t("locationtrail.exDecided"), value: n(c.decided),
        op: "add" },
      { text: t("locationtrail.exWithdrawn"), value: n(c.withdrawn),
        op: "less" },
      { text: t("locationtrail.agreedLabel"), value: n(c.agreed),
        op: "total" },
    ],
    notComputed: [], scope: t("locationtrail.exScope") };
}

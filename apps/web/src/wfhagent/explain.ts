import type { Explanation } from "../components/explain/types";
import type { T } from "../i18n/t";
import type { EvidenceRow } from "./model";

const count = (t: T, n: number) => ({ kind: "count" as const, n,
  text: t("wfh.minutes", { count: n }) });

/**
 * Why a day shows what it shows: the minutes the agent sent, the
 * paused minutes, the clocked minutes and what is left unaccounted.
 * Counts only; no pay is worked out from them.
 */
export function dayExplain(t: T, e: EvidenceRow, who: string)
  : Explanation {
  return { id: `wfh:${who}:${e.date}`, title: t("wfh.explainTitle"),
    subject: `${who}, ${e.date}`, summary: t("wfh.explainSummary"),
    result: { label: t("wfh.explainGap"), value: count(t, e.gapMinutes) },
    inputs: [
      { label: t("wfh.explainActive"), value: count(t, e.activeMinutes),
        from: t("wfh.explainFrom") },
      { label: t("wfh.explainIdle"), value: count(t, e.idleMinutes),
        from: t("wfh.explainFrom") },
      { label: t("wfh.explainClocked"), value: count(t, e.clockedMinutes),
        from: t("wfh.explainFromClock") },
    ],
    rules: [{ text: t("wfh.explainRule"), status: "convention",
      statusLabel: null, citation: null }],
    steps: [
      { text: t("wfh.explainClocked"), value: count(t, e.clockedMinutes),
        op: "add" },
      { text: t("wfh.explainActive"), value: count(t, e.activeMinutes),
        op: "less" },
      { text: t("wfh.explainIdle"), value: count(t, e.idleMinutes),
        op: "less" },
      { text: t("wfh.explainPaused"), value: count(t, e.pausedMinutes),
        op: "less" },
      { text: t("wfh.explainGap"), value: count(t, e.gapMinutes),
        op: "total" },
    ],
    notComputed: [t("wfh.explainNot")], scope: t("wfh.explainScope") };
}

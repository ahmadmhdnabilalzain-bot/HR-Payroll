// NEEDS NATIVE REVIEW: the Arabic label is authored by Claude.
import type { Area } from "../nav/types";

/**
 * The Bank channel page, under Pay: choose a demo file layout, send the
 * salary file or a supplier batch over the Demo channel, read the
 * result lines and see each line matched. HR and the General Manager
 * only: the IT manager sees no pay. Not a decision in the approvals
 * inbox, so "Waiting for a decision" never moves.
 */
export const AREAS: readonly Area[] = [
  { id: "bankchan.page", section: "pay", group: "month",
    label: { en: "Bank channel", ar: "قناة الدفع البنكية" },
    status: "live", archetype: "custom", roles: ["hr", "gm"],
    route: { section: "bankchan", rest: [] },
    keywords: "bank channel demo channel send salary file supplier " +
      "batch result lines match matched rejected missing unexpected " +
      "file layout" },
];

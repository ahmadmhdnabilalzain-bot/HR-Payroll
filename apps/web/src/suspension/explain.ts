import type { Explanation } from "../components/explain/types";
import { UNPAID_PERCENT, type PayEffect } from "./effect";
import { MODE_KEY } from "./words";
import type { S } from "./text";

/**
 * The working behind each figure on the pay effect block, in the
 * reader's language: the monthly gross, the day's rate and the effect.
 * Money stays in fils (the shared panel draws it and masks it).
 */
type Which = "effect" | "daily" | "gross";

export function explainEffect(s: S, name: string, e: PayEffect,
  which: Which): Explanation {
  const id = `suspension:${which}:${e.employeeId}:${e.month}`;
  const pct = UNPAID_PERCENT[e.mode];
  const mode = s(MODE_KEY[e.mode]);
  const money = (fils: bigint) => ({ kind: "money" as const,
    fils: fils as PayEffect["gross"] });
  const base = { id, subject: name, notComputed: [s("exNotApplied")],
    scope: s("exScope") };
  const gross = { label: s("exInGross"), value: money(e.gross),
    from: s("exFromPayslip") };
  if (which === "gross") {
    return { ...base, title: s("exGrossTitle"),
      summary: s("exGrossSummary"),
      result: { label: s("exInGross"), value: money(e.gross) },
      inputs: [gross], rules: [],
      steps: [{ text: s("exGrossSummary"), value: money(e.gross) }] };
  }
  const days = { label: s("exInDays"), value: { kind: "count" as const,
    n: e.days, text: s("peDays_n", { count: e.days }) },
  from: s("exFromRecord") };
  const divisor = { label: s("exInDivisor"), value: { kind: "count" as const,
    n: e.divisor, text: s("peDays_n", { count: e.divisor }) },
  from: s("exFromPolicy") };
  if (which === "daily") {
    return { ...base, title: s("exDailyTitle"),
      summary: s("exDailySummary"),
      result: { label: s("exDailyTitle"), value: money(e.daily) },
      inputs: [gross, divisor], rules: [],
      steps: [{ text: s("exStepDaily"), value: money(e.daily) }] };
  }
  const held = e.mode === "hold";
  return { ...base, title: s("exTitle"), summary: s("exSummary"),
    result: { label: held ? s("exLabelHeld") : s("exLabelEffect"),
      value: money(held ? e.held : e.reduction) },
    inputs: [gross, days, divisor, { label: s("exInPolicy"),
      value: { kind: "text", text: `${mode} (${e.version})` },
      from: s("exFromPolicy") }],
    rules: [{ text: s("exRule", { mode, pct }), status: "unsourced",
      statusLabel: s("exScope"), citation: null }],
    steps: [{ text: s("exStepDaily"), value: money(e.daily) },
      { text: s("exStepPay"), value: money(e.suspendedPay) },
      { text: s("exStepShare", { pct }),
        value: money(held ? e.held : e.reduction) }] };
}

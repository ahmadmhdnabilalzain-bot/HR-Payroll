import {
  DEMO_CODES,
  demoFunds,
  demoLines,
  demoReference,
  fils,
  type LineStatus,
} from "@payroll/engine";
import {
  cleanRule,
  runChannel,
  salarySent,
  sentBatch,
  type ChanReport,
} from "../../bankchan/match";
import type { DemoSend, FileLine, ResultLine } from "./model";

/**
 * The Demo channel in the web demo (LEDGER 24cb). It uses the engine's
 * demo rules (the same functions the API's demo channel runs), so a
 * line's answer here equals the answer there. It reaches no institution
 * and says so on every screen; a real channel is connected later from
 * the institution's own file template or API.
 */

/** Why a line came back, in the words stored with the result. */
export const DEMO_WHY: Record<"demo-rule" | "no-funds", string> = {
  "demo-rule": "Demo rule: this line was set to come back",
  "no-funds": "Demo rule: funds short, nothing was paid" };

/** FNV-1a, 32 bits, eight hex digits: the same name, the same text. */
function hex8(text: string): string {
  let h = 0x811c9dc5;
  for (const ch of text) {
    h = Math.imul(h ^ ch.codePointAt(0)!, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, "0");
}

/** The demo's own reference for a file: "SBX-" and eight characters. */
export const demoRefOf = (fileName: string): string =>
  demoReference(hex8(fileName).repeat(8));

/** Line numbers typed as "2, 5 7": whole, in range, no repeats. */
export function parseRejectLines(text: string, max: number): number[] {
  const out = new Set<number>();
  for (const part of text.split(/[\s,;]+/)) {
    const n = Number(part);
    if (part !== "" && Number.isInteger(n) && n >= 1 && n <= max) {
      out.add(n);
    }
  }
  return [...out].sort((a, b) => a - b);
}

/**
 * The engine numbers lines 1 to n; the demo's file may count text lines
 * (a header first), so the rule is run on positions and mapped back to
 * the file's own line numbers.
 */
const sums = (known: readonly FileLine[]) => {
  const lines = known.map((k, i) => ({ line: i + 1, fils: fils(BigInt(
    k.fils)) }));
  return { count: lines.length, lines,
    total: lines.reduce((a, l) => a + l.fils, 0n) as ReturnType<
      typeof fils> };
};

const positions = (known: readonly FileLine[], rule: DemoSend |
  { rejectLines: number[]; fundsShort: boolean }) => ({
  fundsShort: rule.fundsShort,
  rejectLines: known.flatMap((k, i) => rule.rejectLines.includes(k.line)
    ? [i + 1] : []) });

/** What the demo says at the send: funds, by the stored rule. A layout,
 * lines left out and an extra line are kept with it when given. */
export function demoSendFor(known: readonly FileLine[], rule:
  { rejectLines: number[]; fundsShort: boolean } & Partial<Pick<DemoSend,
    "layout" | "dropLines" | "extra">>): DemoSend {
  const f = demoFunds(sums(known), positions(known, rule));
  return { rejectLines: rule.rejectLines, fundsShort: rule.fundsShort,
    funds: f.state === "insufficient" ? "insufficient" : "confirmed",
    ...(rule.layout === undefined ? {} : { layout: rule.layout,
      dropLines: rule.dropLines ?? [], extra: rule.extra === true }) };
}

/** The salary file's id in a sent batch (the extra line's prefix). */
export const SALARY_BATCH = "SAL";

/**
 * A demo send with a layout, run through the bank channel loop: the
 * file and the result written in the layout, read back and matched by
 * reference, account and amount (bankchan/match.ts). Null for a send
 * without a layout (read as before) or a layout that cannot hold it.
 */
export function salaryChannel(records: Parameters<typeof salarySent>[0],
  d: DemoSend | undefined, date: string): ChanReport | null {
  if (d?.layout === undefined) return null;
  const sent = salarySent(records);
  return runChannel(sent, sentBatch("salary", SALARY_BATCH, d.layout, sent),
    date, cleanRule(d, sent));
}

/** The words a line the result left out is stored with. */
export const MISSING_WHY = "Not in the Demo channel's result lines: " +
  "ask before paying it again";

/**
 * The result the pay run keeps, from a matched report: a matched line is
 * paid; a rejected line comes back with its code; a line missing from
 * the result is not assumed paid, so it is kept as returned and goes
 * through the same rectification path. An unexpected line was never in
 * the file, so it has no line here (the Bank channel page lists it).
 */
export function matchedResultLines(known: readonly FileLine[],
  r: ChanReport): ResultLine[] {
  return known.map((k): ResultLine => {
    const m = r.report.lines.find((x) => x.sent?.line === k.line);
    const base = { line: k.line, name: k.name, fils: k.fils };
    if (m?.state === "matched") return { ...base, status: "paid", why: "" };
    if (m?.state === "rejected") {
      return { ...base, status: "rejected", why: `${m.code}: ${DEMO_WHY[
        m.code === DEMO_CODES.funds ? "no-funds" : "demo-rule"]}` };
    }
    return { ...base, status: "rejected", why: MISSING_WHY };
  });
}

/** The per-line answer of a demo send, as the result's lines. */
export function demoResultLines(known: readonly FileLine[], d: DemoSend):
  ResultLine[] {
  return demoLines(sums(known), positions(known, d)).map((l: LineStatus):
  ResultLine => {
    const k = known[l.line - 1]!;
    return l.state === "paid"
      ? { line: k.line, name: k.name, fils: k.fils, status: "paid",
        why: "" }
      : { line: k.line, name: k.name, fils: k.fils, status: "rejected",
        why: DEMO_WHY[l.reason === "no-funds" ? "no-funds"
          : "demo-rule"] };
  });
}

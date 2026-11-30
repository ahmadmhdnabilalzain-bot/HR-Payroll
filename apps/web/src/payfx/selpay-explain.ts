import {
  money,
  text,
  type Explanation,
  type ExplainStep,
} from "../components/explain/types";
import type { SelRow } from "../selpay/model";

/**
 * The explain drawer of one person's split payment: the net, the part
 * paid now, the part held for later and why, and where the held part
 * goes. English, like the run's explanations. The working adds up to
 * the net to the fils (now plus held is the net).
 */
export function selpayExplain(r: SelRow, name: string, scope: string,
  month: string): Explanation {
  const steps: ExplainStep[] = [
    { text: "Net pay this month", value: money(r.net), op: "add" },
    { text: "Held for later", value: money(r.held), op: "less" },
    { text: "Paid now, in this month's payment file", value: money(r.now),
      op: "total" },
  ];
  const where = r.state === "released"
    ? `Released: the held part is carried into ${month}'s file.`
    : r.state === "waiting"
      ? "Waiting for a second person to sign it off: nothing is held yet."
      : "Held until HR releases it; then it joins the next run's file.";
  return {
    id: `selpay:${r.employeeId}`,
    title: "Pay some now, the rest later",
    subject: name,
    summary: r.split.reason === "" ? where : `${where} Why: ` +
      `${r.split.reason}.`,
    result: { label: "Paid now", value: money(r.now) },
    inputs: [
      { label: "Net pay", value: money(r.net), from: "This month's pay run" },
      { label: "Held for later", value: money(r.held),
        from: r.split.basisPoints === null ? "Amount set by HR"
          : `${Number(r.split.basisPoints) / 100}% paid now, set by HR` },
      { label: "Set on", value: text(r.split.on), from: "Audit trail" },
    ],
    rules: [],
    steps,
    notComputed: ["Nothing is taken off the net: the held part is still " +
      "the person's pay, only paid later.",
    "A person with no account number stays held out whole, as before."],
    scope,
  };
}

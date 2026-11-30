import { matchWithTolerance, type MatchLineIn, type MatchLineOut }
  from "@payroll/engine";
import { Explainable } from "../components/explain/Explain";
import { DataTable, type Column } from "../ui/DataTable";
import { Status as Mark, type Tone } from "../ui/Status";
import { Amt } from "./Bits";
import { matchInputs } from "./derive";
import { matchExplain } from "./match-explain";
import type { Invoice, OrderLine } from "./model";
import { qtyText } from "./receipt-qty";
import type { Pur } from "./usePur";
import g from "./purchase-gr.module.css";
import d from "./purchase-doc.module.css";

/** The match result as a mark: a failed match is the loudest word. */
export const MATCH_TONE: Record<"matched" | "within-tolerance" |
  "mismatch", Tone> = { matched: "done", "within-tolerance": "check",
  mismatch: "bad" };

interface Row { x: MatchLineIn; l: OrderLine; r: MatchLineOut }

/**
 * The three-way table of one bill: the result first, then per line
 * what was ordered, received and billed, the prices and the
 * difference (signed, bold), the flags and the line's status. Each
 * status opens its working. Works on a bill being typed too.
 */
export function MatchTable(p: { pur: Pur; inv: Invoice }) {
  const { pur, inv } = p;
  const { say } = pur;
  const o = pur.p.orders.find((x) => x.id === inv.orderId);
  if (o === undefined) return null;
  const ins: MatchLineIn[] = matchInputs(pur.p, inv, pur.pay);
  const t = pur.p.settings.tolerances;
  const out = matchWithTolerance(ins, t);
  const rows: Row[] = [];
  ins.forEach((x, k) => {
    const l = o.lines.find((y) => y.id === x.orderLineId);
    const r = out.lines[k];
    if (l !== undefined && r !== undefined) rows.push({ x, l, r });
  });
  const cols: Column<Row>[] = [
    { key: "l", head: say("inv.line"), cell: ({ l }) => l.description },
    { key: "o", head: say("inv.ordered"), end: true,
      cell: ({ l }) => qtyText(l.qtyMilli) },
    { key: "r", head: say("inv.received"), end: true,
      cell: ({ x }) => qtyText(x.receivedMilli) },
    { key: "b", head: say("inv.before"), end: true,
      cell: ({ x }) => qtyText(x.billedBeforeMilli) },
    { key: "n", head: say("inv.now"), end: true,
      cell: ({ x }) => qtyText(x.billedMilli) },
    { key: "op", head: say("inv.orderPrice"), end: true,
      cell: ({ x }) => <Amt n={x.orderUnit} /> },
    { key: "bp", head: say("inv.billPrice"), end: true,
      cell: ({ x }) => <Amt n={x.billedUnit} /> },
    { key: "v", head: say("inv.variance"), end: true, cell: ({ r }) => (
      <strong className={d["diff"]}>{r.netVarianceFils > 0 ? "+" : ""}
        <Amt n={r.netVarianceFils} /></strong>) },
    { key: "f", head: say("inv.flags"), cell: ({ r }) => r.flags.length === 0
      ? "-" : <ul className={g.flags}>{r.flags.map((f) =>
        <li key={f}>{say(`inv.fl.${f}`)}</li>)}</ul> },
    { key: "s", head: say("inv.status"), cell: ({ x, l, r }) => (
      <Explainable explanation={matchExplain(inv, l.description, x, r, t,
        say)}>
        <Mark tone={MATCH_TONE[r.status]}>{say(`inv.st.${r.status}`)}
        </Mark></Explainable>) }];
  return (
    <>
      <p className={d["result"]} data-bad={out.status === "mismatch" ||
        undefined} role="status">
        <Mark tone={MATCH_TONE[out.status]}>{say(`inv.st.${out.status}`)}
        </Mark>
        <span>{say(`inv.stw.${out.status}`)}</span>
      </p>
      <DataTable caption={say("inv.three")} columns={cols} rows={rows}
        rowKey={(r) => r.x.orderLineId} />
    </>
  );
}

/** The overall status of a bill, for lists. */
export const matchStatusOf = (pur: Pur, inv: Invoice) =>
  matchWithTolerance(matchInputs(pur.p, inv, pur.pay),
    pur.p.settings.tolerances).status;

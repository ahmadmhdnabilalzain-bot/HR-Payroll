import { useState } from "react";
import b from "../ui/button.module.css";
import { accountLabel } from "../payables/chart";
import { Amt } from "./Bits";
import { Facts } from "./doc";
import { DataTable, type Column } from "../ui/DataTable";
import { lineNet } from "./derive";
import type { Order, OrderLine, OrderTerms } from "./model";
import { diffOf, type DiffItem } from "./order-diff";
import { qtyText } from "./po-util";
import type { Pur } from "./usePur";
import s from "../payables/payables.module.css";
import x from "./purchase-po.module.css";

/** The sign-off route: each step, who signed it and when, what is next. */
export function RouteView(p: { pur: Pur; o: Order }) {
  const { pur, o } = p;
  const { say } = pur;
  const declined = o.signs.find((g) => g.verdict === "decline");
  if (o.route.length === 0) {
    return <>
      {declined !== undefined && <p className={s.note}>{say(
        "po.step.declined", { name: pur.who(declined.by),
          role: say(`po.role.${declined.role}`),
          date: pur.day(declined.on), reason: declined.reason })}</p>}
      <p className={s.muted}>{say("po.routeNone")}</p></>;
  }
  return (
    <ol className={x.route}>
      {o.route.map((role, i) => {
        const g = o.signs[i];
        const r = say(`po.role.${role}`);
        return (
          <li key={`${role}${i}`} data-done={g?.verdict === "sign-off"}>
            {g === undefined ? say(i === o.signs.length &&
              o.state === "waiting" ? "po.step.next" : "po.step.later",
            { role: r }) : g.verdict === "sign-off"
              ? say("po.step.done", { role: r, name: pur.who(g.by),
                date: pur.day(g.on) })
              : say("po.step.declined", { role: r, name: pur.who(g.by),
                date: pur.day(g.on), reason: g.reason })}
          </li>);
      })}
    </ol>
  );
}

/** A read-only table of an order's lines (any version). */
export function LinesTable(p: { pur: Pur; lines: readonly OrderLine[] }) {
  const { pur } = p;
  const { say } = pur;
  const cols: Column<OrderLine>[] = [
    { key: "l", head: say("po.col.line"), cell: (l) => l.description },
    { key: "a", head: say("po.col.account"),
      cell: (l) => accountLabel(l.account, pur.lang) },
    { key: "x", head: say("po.col.tax"), cell: (l) => l.taxCode },
    { key: "q", head: say("po.col.qty"), end: true,
      cell: (l) => qtyText(l.qtyMilli) },
    { key: "u", head: say("po.col.unit"), end: true,
      cell: (l) => <Amt n={l.unitFils} /> },
    { key: "n", head: say("po.col.net"), end: true,
      cell: (l) => <Amt n={lineNet(l)} /> }];
  return <DataTable caption={say("po.form.lines")} columns={cols}
    rows={[...p.lines]} rowKey={(l) => l.id} />;
}

const TERM_KEY = { payDays: "po.term.payDays", deliveryDate:
  "po.term.deliveryDate", deliverTo: "po.term.deliverTo",
notes: "po.term.notes" } as const;

function diffWord(pur: Pur, d: DiffItem): string {
  return d.kind === "term" ? pur.say("po.d.term",
    { t: pur.say(TERM_KEY[d.term]) })
    : pur.say(`po.d.${d.kind}`, { d: d.description });
}

/** The terms in words (any version). */
export function TermsView(p: { pur: Pur; terms: OrderTerms }) {
  const { pur, terms } = p;
  const { say } = pur;
  return <Facts items={[
    [say("po.term.payDays"), say("po.payDaysText", { n: terms.payDays })],
    [say("po.term.deliveryDate"), pur.day(terms.deliveryDate) || "-"],
    [say("po.term.deliverTo"), terms.deliverTo || "-"],
    [say("po.term.notes"), terms.notes || "-"]]} />;
}

/** Every earlier version: why it changed, a plain summary of what
 * changed, and the old lines and terms on request. */
export function Versions(p: { pur: Pur; o: Order }) {
  const { pur, o } = p;
  const { say } = pur;
  const [open, setOpen] = useState<number | null>(null);
  if (o.versions.length === 0) {
    return <p className={s.muted}>{say("po.versionsNone")}</p>;
  }
  return (
    <div className={s.form}>
      {[...o.versions].reverse().map((v) => {
        const i = o.versions.indexOf(v);
        const after = o.versions[i + 1] ?? o;
        const diff = diffOf(v, after);
        const shown = open === v.version;
        return (
          <section key={v.version} className={x.version}>
            <strong>{say("po.v.row", { v: v.version })}</strong>
            <span className={s.muted}>{say("po.v.replaced", {
              date: pur.day(v.on), name: pur.who(v.by), reason: v.reason,
              next: after === o ? o.version : after.version })}</span>
            <span>{say("po.v.diff", { v: after === o ? o.version
              : after.version })}</span>
            {diff.length === 0 ? <span className={s.muted}>
              {say("po.v.same")}</span> : <ul className={s.checks}>
              {diff.map((d, k) => <li key={k}>{diffWord(pur, d)}</li>)}
            </ul>}
            <div className={s.actions}>
              <button type="button" className={`${b.btn} ${b.quiet}`}
                aria-expanded={shown}
                onClick={() => setOpen(shown ? null : v.version)}>
                {say(shown ? "po.v.hide" : "po.v.show",
                  { v: v.version })}</button>
            </div>
            {shown && <>
              <LinesTable pur={pur} lines={v.lines} />
              <TermsView pur={pur} terms={v.terms} />
            </>}
          </section>);
      })}
    </div>
  );
}

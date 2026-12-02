import { useState } from "react";
import b from "../ui/button.module.css";
import { accountLabel } from "../payables/chart";
import { Amt } from "./Bits";
import { Card } from "../ui/kit";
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
      {declined !== undefined && <Card variant="tinted" tone="critical">
        <p>{say("po.step.declined", { name: pur.who(declined.by),
          role: say(`po.role.${declined.role}`),
          date: pur.day(declined.on), reason: declined.reason })}</p></Card>}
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
  return (
    <div className={s.scroll}>
      <table className={s.table}>
        <thead><tr><th>{say("po.col.line")}</th>
          <th>{say("po.col.account")}</th><th>{say("po.col.tax")}</th>
          <th className={s.num}>{say("po.col.qty")}</th>
          <th className={s.num}>{say("po.col.unit")}</th>
          <th className={s.num}>{say("po.col.net")}</th></tr></thead>
        <tbody>
          {p.lines.map((l) => (
            <tr key={l.id}><td>{l.description}</td>
              <td>{accountLabel(l.account, pur.lang)}</td>
              <td>{l.taxCode}</td>
              <td className={s.num}>{qtyText(l.qtyMilli)}</td>
              <td className={s.num}><Amt n={l.unitFils} /></td>
              <td className={s.num}><Amt n={lineNet(l)} /></td></tr>))}
        </tbody>
      </table>
    </div>
  );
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
  return (
    <ul className={s.where}>
      <li><strong>{say("po.term.payDays")}</strong>
        {say("po.payDaysText", { n: terms.payDays })}</li>
      <li><strong>{say("po.term.deliveryDate")}</strong>
        {pur.day(terms.deliveryDate) || "-"}</li>
      <li><strong>{say("po.term.deliverTo")}</strong>
        {terms.deliverTo || "-"}</li>
      <li><strong>{say("po.term.notes")}</strong>{terms.notes || "-"}</li>
    </ul>
  );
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
          <Card as="section" key={v.version} variant="flat" pad="sm"
            container>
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
          </Card>);
      })}
    </div>
  );
}

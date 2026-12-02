import { useState } from "react";
import { hrefOf } from "../demo/route";
import { Card, SectionHeader } from "../ui/kit";
import { Empty } from "../ui/templates";
import b from "../ui/button.module.css";
import { Amt, Back, Err, Page, Status, Tabs } from "./Bits";
import { planVoid } from "./plan";
import { Receipt } from "./Receipt";
import type { Pos } from "./usePos";
import { saleOf } from "./world";
import s from "./pos.module.css";

type Filter = "all" | "done" | "void" | "queued";
type How = "all" | "cash" | "card";
const FILTERS: Filter[] = ["all", "done", "void", "queued"];
const HOWS: How[] = ["all", "cash", "card"];

/** `#/pos/sales`: every receipt, filtered by number, state and method. */
export function SalesList(p: { pos: Pos }) {
  const { pos } = p;
  const { say, w } = pos;
  const [text, setText] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [how, setHow] = useState<How>("all");
  const q = text.replace(/\s+/g, "").toUpperCase();
  const inFilter = (x: (typeof w.sales)[number], f: Filter): boolean =>
    f === "all" || (f === "void" ? x.void !== null
      : f === "queued" ? x.sync === "queued" && x.void === null
        : x.void === null);
  const inHow = (x: (typeof w.sales)[number], h: How): boolean =>
    h === "all" || x.payments.some((y) => y.method === h);
  const rows = [...w.sales].reverse().filter((x) =>
    (q === "" || x.number.includes(q)) && inFilter(x, filter) &&
    inHow(x, how));
  // A chip with nothing behind it is not drawn (never "all" or the
  // chosen one): it would be a blank page one press away.
  const filters = FILTERS.filter((f) => f === "all" || f === filter ||
    w.sales.some((x) => inFilter(x, f)));
  const hows = HOWS.filter((f) => f === "all" || f === how ||
    w.sales.some((x) => inHow(x, f)));
  return (
    <Page title={say("sa.title")}>
      <Tabs at="sales" say={say} office={pos.canPrice} />
      <p className={s.muted}>{say("sa.intro")}</p>
      <label className={s.field}>{say("sa.find")}
        <input type="search" value={text} dir="ltr"
          onChange={(e) => setText(e.target.value)} /></label>
      <div className={b.seg} role="group" aria-label={say("sa.filter")}>
        {filters.map((f) => (
          <button key={f} type="button" aria-pressed={filter === f}
            className={b.segItem}
            onClick={() => setFilter(f)}>{say(`sf.${f}`)}</button>))}
      </div>
      <div className={b.seg} role="group" aria-label={say("sa.how")}>
        {hows.map((f) => (
          <button key={f} type="button" aria-pressed={how === f}
            className={b.segItem}
            onClick={() => setHow(f)}>{say(`sh2.${f}`)}</button>))}
      </div>
      {rows.length === 0 && <Empty compact title={say("sa.none")} />}
      <Card as="div" pad="none" container>
        <ul className={s.rows}>
          {rows.map((x) => (
            <li key={x.id} className={s.row}>
              <div className={s.rowMain}>
                <a href={hrefOf("pos", "sales", x.id)}>
                  <strong>{x.number}</strong></a>
                <span>{pos.who(x.cashier)}</span>
                <span className={s.muted}>{pos.day(x.date)}</span>
              </div>
              <div className={s.rowSide}>
                {x.void !== null ? <Status state="void"
                  word={say("sa.void")} /> : x.sync === "queued"
                  ? <Status state="queued" word={say("rc.queuedShort")} />
                  : null}
                <Amt n={x.total} />
              </div>
            </li>))}
        </ul>
      </Card>
    </Page>
  );
}

/** `#/pos/sales/<id>`: one receipt, with its void and its return. */
export function SalePage(p: { pos: Pos; id: string }) {
  const { pos } = p;
  const { say, w } = pos;
  const x = saleOf(w, p.id);
  const [reason, setReason] = useState("");
  const [err, setErr] = useState("");
  if (x === undefined) {
    return <Page title={say("sa.title")}>
      <Tabs at="sales" say={say} office={pos.canPrice} />
      <p className={s.muted}>{say("sa.gone")}</p></Page>;
  }
  const ctx = { seat: pos.seat, log: pos.state.ledgerLog,
    host: pos.state };
  const voidIt = (): void => {
    const r = planVoid(w, ctx, { saleId: x.id, reason, by: pos.me,
      on: pos.today });
    if (!r.ok) { setErr(say(`why.${r.why}`)); return; }
    setErr("");
    pos.act({ type: "pos-void", saleId: x.id, reason, by: pos.me,
      on: pos.today });
  };
  const canVoid = pos.canWork && x.void === null &&
    w.shifts.some((y) => y.id === x.shiftId && y.status === "open");
  return (
    <Page title={say("sa.heading", { no: x.number })}>
      <Tabs at="sales" say={say} office={pos.canPrice} />
      <Back say={say} k="sa.back" rest={["sales"]} />
      <Receipt pos={pos} sale={x} />
      <div className={s.actions}>
        {x.void === null && <a className={`${b.btn} ${b.quiet}`}
          href={hrefOf("pos", "returns", x.id)}>{say("sa.return")}</a>}
      </div>
      {canVoid && <Card as="section" pad="md" container
        labelledBy="void">
        <SectionHeader id="void" level={2} title={say("sa.voidTitle")} />
        <p className={s.muted}>{say("sa.voidHelp")}</p>
        <label className={s.field}>{say("sa.voidReason")}
          <input value={reason}
            onChange={(e) => setReason(e.target.value)} /></label>
        <Err text={err} />
        <button type="button" className={`${b.btn} ${b.quiet}`}
          onClick={voidIt}>{say("sa.voidDo")}</button>
      </Card>}
    </Page>
  );
}

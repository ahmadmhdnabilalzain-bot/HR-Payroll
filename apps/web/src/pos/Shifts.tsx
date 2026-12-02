import { useState } from "react";
import { Explainable } from "../components/explain/Explain";
import { hrefOf } from "../demo/route";
import { Card, SectionHeader } from "../ui/kit";
import b from "../ui/button.module.css";
import {
  Amt,
  Back,
  CountForm,
  countsBad,
  countsOf,
  Err,
  Page,
  Signed,
  Status,
  Tabs,
} from "./Bits";
import { expectedExplain, varianceExplain } from "./explain";
import { DENOMS } from "./model";
import { reasonOk, whyNotDated } from "./rules";
import type { Pos } from "./usePos";
import { countTotal, openShift, shiftOf, statsOf } from "./world";
import s from "./pos.module.css";

/** Count the float by denomination and open the shift. */
export function OpenShift(p: { pos: Pos }) {
  const { pos } = p;
  const { say } = pos;
  const [count, setCount] = useState<Record<string, string>>({});
  const [err, setErr] = useState("");
  if (!pos.canWork) return null;
  const open = (): void => {
    const why = countsBad(count) ? "bad-count"
      : whyNotDated(pos.state.ledgerLog, pos.today);
    if (why !== null) { setErr(say(`why.${why}`)); return; }
    setErr("");
    pos.act({ type: "pos-shift-open", count: countsOf(count), by: pos.me,
      on: pos.today });
  };
  return (
    <div className={s.form}>
      <SectionHeader level={3} title={say("sh.floatTitle")} />
      <p className={s.muted}>{say("sh.floatHelp")}</p>
      <CountForm say={say} value={count} onChange={setCount} />
      <Err text={err} />
      <button type="button" className={`${b.btn} ${b.primary}`}
        onClick={open}>{say("sh.open")}</button>
    </div>
  );
}

/** `#/pos/shifts`: every shift, newest first. */
export function ShiftList(p: { pos: Pos }) {
  const { pos } = p;
  const { say, w } = pos;
  const rows = [...w.shifts].reverse();
  return (
    <Page title={say("sh.title")}>
      <Tabs at="shifts" say={say} office={pos.canPrice} />
      <p className={s.muted}>{say("sh.intro")}</p>
      {openShift(w) === undefined && <Card as="section" pad="md"
        container>
        <SectionHeader level={2} title={say("till.noShift")} />
        <OpenShift pos={pos} /></Card>}
      <Card as="div" pad="none" container>
        <ul className={s.rows}>
          {rows.map((x) => (
            <li key={x.id} className={s.row}>
              <div className={s.rowMain}>
                <a href={hrefOf("pos", "shifts", x.id)}>
                  <strong>{x.number}</strong></a>
                <span>{pos.who(x.cashier)}</span>
                <span className={s.muted}>{say("sh.opened",
                  { day: pos.day(x.openedOn) })}</span>
              </div>
              <div className={s.rowSide}>
                <Status state={x.status} word={say(`ss.${x.status}`)} />
                {x.status === "closed" && <Signed n={x.variance} />}
              </div>
            </li>))}
        </ul>
      </Card>
    </Page>
  );
}

/** `#/pos/shifts/<id>`: the shift report, and its close when open. */
export function ShiftPage(p: { pos: Pos; id: string }) {
  const { pos } = p;
  const { say, w } = pos;
  const sh = shiftOf(w, p.id);
  if (sh === undefined) {
    return <Page title={say("sh.title")}>
      <Tabs at="shifts" say={say} office={pos.canPrice} />
      <p className={s.muted}>{say("sh.gone")}</p></Page>;
  }
  const st = statsOf(w, sh);
  const sales = w.sales.filter((x) => x.shiftId === sh.id);
  const closed = sh.status === "closed";
  return (
    <Page title={say("sh.heading", { no: sh.number })}>
      <Tabs at="shifts" say={say} office={pos.canPrice} />
      <Back say={say} k="sh.back" rest={["shifts"]} />
      <p><Status state={sh.status} word={say(`ss.${sh.status}`)} /></p>
      <Card as="section" pad="md" container>
        <ul className={s.where}>
          <li><strong>{say("sh.cashier")}</strong>{pos.who(sh.cashier)}</li>
          <li><strong>{say("sh.openedOn")}</strong>{pos.day(sh.openedOn)}</li>
          {closed && <li><strong>{say("sh.closedOn")}</strong>
            {pos.day(sh.closedOn)}, {pos.who(sh.closedBy)}</li>}
          <li><strong>{say("sh.float")}</strong><Amt n={sh.float} /></li>
          <li><strong>{say("sh.salesCount")}</strong>{pos.num(st.count)}</li>
          <li><strong>{say("sh.returnsCount")}</strong>
            {pos.num(st.returns)}</li>
          <li><strong>{say("sh.net")}</strong><Amt n={st.net - st.retNet} />
          </li>
          <li><strong>{say("sh.vat")}</strong><Amt n={st.vat - st.retVat} />
          </li>
          <li><strong>{say("sh.cashSales")}</strong><Amt n={st.cashSales} />
          </li>
          <li><strong>{say("sh.cardSales")}</strong><Amt n={st.cardSales} />
          </li>
          <li><strong>{say("sh.cashRefunds")}</strong>
            <Amt n={st.cashRefunds} /></li>
          <li><strong>{say("sh.cardRefunds")}</strong>
            <Amt n={st.cardRefunds} /></li>
          <li><strong>{say("sh.expected")}</strong>
            <Explainable explanation={expectedExplain(sh.id, sh.number,
              sh.float, st, say)}><Amt n={closed ? sh.expected : st.expected} />
            </Explainable></li>
          {closed && <>
            <li><strong>{say("sh.counted")}</strong><Amt n={sh.counted} />
            </li>
            <li><strong>{say("sh.variance")}</strong>
              <Explainable explanation={varianceExplain(sh.id, sh.number,
                sh.counted, sh.expected, say)}>
                <Signed n={sh.variance} /></Explainable></li>
            {sh.reason !== "" && <li><strong>{say("sh.reason")}</strong>
              {sh.reason}</li>}
          </>}
        </ul>
        <p className={s.honest}>{say(closed ? "sh.lockedNote"
          : "sh.openNote")}</p>
      </Card>
      {!closed && pos.canWork && <CloseShift pos={pos} id={sh.id} />}
      <SectionHeader level={2} title={say("sh.salesOf")} />
      {sales.length === 0 && <p className={s.muted}>{say("sh.noSales")}</p>}
      <Card as="div" pad="none" container>
        <ul className={s.rows}>
          {sales.map((x) => (
            <li key={x.id} className={s.row}>
              <div className={s.rowMain}>
                <a href={hrefOf("pos", "sales", x.id)}>
                  <strong>{x.number}</strong></a>
                <span className={s.muted}>{pos.day(x.date)}</span>
              </div>
              <div className={s.rowSide}>
                {x.void !== null && <Status state="void"
                  word={say("sa.void")} />}
                <Amt n={x.total} />
              </div>
            </li>))}
        </ul>
      </Card>
    </Page>
  );
}

/** Count the drawer, see expected and variance, close and lock. */
function CloseShift(p: { pos: Pos; id: string }) {
  const { pos } = p;
  const { say, w } = pos;
  const sh = shiftOf(w, p.id)!;
  const st = statsOf(w, sh);
  const [count, setCount] = useState<Record<string, string>>({});
  const [reason, setReason] = useState("");
  const [err, setErr] = useState("");
  const counted = countTotal(countsOf(count));
  const variance = counted - st.expected;
  const close = (): void => {
    const why = countsBad(count) ? "bad-count" : st.queued > 0 ? "queued"
      : variance !== 0 && !reasonOk(reason) ? "need-reason"
        : whyNotDated(pos.state.ledgerLog, pos.today);
    if (why !== null) {
      setErr(say(`why.${why}`, { n: st.queued }));
      return;
    }
    setErr("");
    pos.act({ type: "pos-shift-close", id: sh.id, count: countsOf(count),
      reason, by: pos.me, on: pos.today });
  };
  return (
    <Card as="section" pad="md" container labelledBy="close">
      <SectionHeader id="close" level={2} title={say("sh.closeTitle")} />
      <p className={s.muted}>{say("sh.closeHelp", { n: DENOMS.length })}</p>
      <CountForm say={say} value={count} onChange={setCount} />
      <ul className={s.where}>
        <li><strong>{say("sh.expected")}</strong><Amt n={st.expected} />
        </li>
        <li><strong>{say("sh.variance")}</strong><Signed n={variance} />
          <span className={s.muted}>{say(variance === 0 ? "sh.vZero"
            : variance < 0 ? "sh.vShort" : "sh.vOver")}</span></li>
      </ul>
      {variance !== 0 && <label className={s.field}>{say("sh.reasonIn")}
        <input value={reason}
          onChange={(e) => setReason(e.target.value)} /></label>}
      {st.queued > 0 && <p role="status">{say("why.queued",
        { n: st.queued })}</p>}
      <Err text={err} />
      <button type="button" className={`${b.btn} ${b.primary}`}
        onClick={close}>{say("sh.close")}</button>
    </Card>
  );
}

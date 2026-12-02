import { useState } from "react";
import { Explainable } from "../components/explain";
import { hrefOf } from "../demo/route";
import b from "../ui/button.module.css";
import { DeclineReason } from "../ui/decline/DeclineReason";
import { useToast } from "../ui/Toast";
import { Amt, crumb, Page, Status, Tabs } from "./Bits";
import { explainFor, rowOf } from "./actualData";
import { mayWork } from "./access";
import { keyOf } from "./model";
import { pctText } from "./report";
import type { Bud } from "./useBud";
import { useReport } from "./useReport";
import { currentReason, reasonsOf } from "./world";
import s from "./budgets.module.css";

/**
 * `#/budgets/actual/reason/<cost centre>/<account>`: one line's figures,
 * every reason ever given (kept as a history, never overwritten) and a
 * form to add a newer one, which supersedes by being added.
 */
export function ReasonPage(p: { bud: Bud; cc: string; account: string }) {
  const { bud, cc, account } = p;
  const { say } = bud;
  const r = useReport(bud);
  const toast = useToast();
  const [text, setText] = useState("");
  const set = bud.state.budgets.settings;
  const line = r.lines.find((l) => l.cc === cc && l.account === account);
  const back = crumb(bud, "act.back", ["actual"]);
  if (line === undefined || line.masked) {
    return <Page title={say("rsn.title")}><Tabs at="actual" say={say} />
      {back}<p className={s.muted}>{say(line === undefined ? "rsn.gone"
        : "act.restricted")}</p></Page>;
  }
  const row = rowOf(`acct:${cc}:${account}`, bud.acctName(account),
    line.income, [line], bud.month, "", undefined);
  const f = row.fig;
  const history = reasonsOf(bud.state.budgets.reasons, bud.year, cc,
    account);
  const now = currentReason(bud.state.budgets.reasons, bud.year, cc,
    account, r.period);
  // Asked only for what was posted in the demo (useReport: the demo
  // opening's seeded history asks for no reason).
  const need = r.needing.includes(keyOf(cc, account));
  const add = (): void => {
    bud.act({ type: "bud-reason", year: bud.year, cc, account,
      period: r.period, text, by: bud.me, on: bud.today });
    setText("");
    toast.show(say(set.reasonSignOff ? "rsn.addedWaiting" : "rsn.added"));
  };
  const fig = (col: number, n: number, signed = false) => (
    <Explainable explanation={explainFor(bud, row, col, bud.month)}>
      <Amt n={n} signed={signed} /></Explainable>);
  return (
    <Page title={say("rsn.heading", { cc: bud.ccName(cc),
      account: bud.acctName(account) })}>
      <Tabs at="actual" say={say} />
      {back}
      <ul className={s.where}>
        <li>{say("col.budget")}: {fig(1, f.budgetYtd)}</li>
        <li>{say("col.actual")}: {fig(2, f.actualYtd)}</li>
        <li>{say("col.var")}: {fig(3, f.varYtd, true)} {pctText(f.bpsYtd)}
          {" "}{say(`rd.${f.reading}`)}</li>
        <li>{say("col.varMtd")}: {fig(6, f.varMtd, true)}</li>
        <li>{say("col.forecast")}: {fig(7, f.forecast)}</li>
      </ul>
      <p className={s.honest}>{say("act.convention")}</p>
      <p className={s.note}>{say(now !== undefined ? "rsn.have" : need
        ? "rsn.need" : "rsn.noNeed")}</p>
      {mayWork(bud.seat) && (
        <div className={s.form}>
          <label className={s.field}>{say("rsn.text")}
            <textarea value={text}
              onChange={(e) => setText(e.target.value)} /></label>
          {set.reasonSignOff && <p className={s.muted}>{say("rsn.second")}
          </p>}
          <div className={s.actions}>
            <button type="button" className={`${b.btn} ${b.primary}`}
              disabled={text.trim().length < 3} onClick={add}>
              {say("rsn.add")}</button>
          </div>
        </div>)}
      <h2 className={s.h2}>{say("rsn.history")}</h2>
      {history.length === 0 && <p className={s.muted}>{say("rsn.none")}</p>}
      <ul className={s.rows}>
        {history.map((h) => (
          <li key={h.id} className={s.row}>
            <div className={s.rowMain}>
              <strong>{h.text}</strong>
              <span className={s.muted}>{say("rsn.by", { name: bud.who(h.by),
                day: bud.day(h.on), period: h.period })}</span>
              <DeclineReason reason={h.declineReason === "" ? null
                : h.declineReason} className={s.muted ?? ""} />
            </div>
            <div className={s.rowSide}>
              <Status state={h.state === "given" ? "signed-off" : h.state}
                word={say(`rs.${h.state}`)} />
            </div>
          </li>))}
      </ul>
      <p><a href={hrefOf("budgets", "approval")}>{say("tab.approval")}</a></p>
    </Page>
  );
}

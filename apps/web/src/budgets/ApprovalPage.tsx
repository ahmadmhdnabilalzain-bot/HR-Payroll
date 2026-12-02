import { useState } from "react";
import { hrefOf } from "../demo/route";
import { rowClick } from "../ui/rowClick";
import b from "../ui/button.module.css";
import { useToast } from "../ui/Toast";
import { Amt, AmountInput, Page, Status, Tabs } from "./Bits";
import { mayWork, maySign } from "./access";
import { budgetTotal, visibleCells } from "./calc";
import type { Settings } from "./model";
import type { Bud } from "./useBud";
import { plainAmt, tryAmt } from "./util";
import { waitingFor } from "./work";
import { Empty } from "../ui/templates";
import { Card, SectionHeader } from "../ui/kit";
import s from "./budgets.module.css";

function Rules(p: { bud: Bud }) {
  const { bud } = p;
  const { say } = bud;
  const toast = useToast();
  const cur = bud.state.budgets.settings;
  const [pct, setPct] = useState(String(cur.pct));
  const [min, setMin] = useState(plainAmt(cur.minFils));
  const [second, setSecond] = useState(cur.reasonSignOff);
  const [bad, setBad] = useState(false);
  const save = (): void => {
    const minFils = tryAmt(min);
    const n = Number(pct);
    if (minFils === null || !Number.isInteger(n) || n < 1 || n > 100) {
      setBad(true);
      return;
    }
    setBad(false);
    const settings: Settings = { pct: n, minFils, reasonSignOff: second };
    bud.act({ type: "bud-settings", settings, by: bud.me });
    toast.show(say("rules.saved"));
  };
  return (
    <Card as="section" pad="md" container labelledBy="bud-rules">
      <div className={s.stack}>
        <SectionHeader id="bud-rules" title={say("rules.title")} />
        <div className={s.form}>
          <p className={s.muted}>{say("rules.intro")}</p>
          <label className={s.field}>{say("rules.pct")}
            <input value={pct} inputMode="numeric" dir="ltr"
              readOnly={!mayWork(bud.seat)}
              onChange={(e) => setPct(e.target.value)} /></label>
          <AmountInput label={say("rules.min")} value={min}
            onChange={setMin} />
          <label className={s.pick}>
            <input type="checkbox" checked={second}
              onChange={(e) => setSecond(e.target.checked)} />
            <span>{say("rules.second")}</span><span />
          </label>
          {bad && <p className={s.error} role="alert">{say("rules.err")}</p>}
          <div className={s.actions}>
            <button type="button" className={`${b.btn} ${b.primary}`}
              disabled={!mayWork(bud.seat)} onClick={save}>
              {say("rules.save")}</button>
          </div>
        </div>
      </div>
    </Card>
  );
}

/** `#/budgets/approval`: what waits for this person, and the variance
 * rules (threshold and whether a second person signs reasons off). */
export function ApprovalPage(p: { bud: Bud }) {
  const { bud } = p;
  const { say, w } = bud;
  const toast = useToast();
  const x = waitingFor(bud.state, bud.me);
  const mineWaiting = w.filter((v) => v.state === "waiting" &&
    !x.budgets.some((y) => y.id === v.id));
  const decide = (id: string, verdict: "sign-off" | "decline"): void => {
    bud.act({ type: "bud-reason-decide", id, verdict, by: bud.me,
      on: bud.today });
    toast.show(say(verdict === "sign-off" ? "act.signedOff"
      : "act.declined"));
  };
  return (
    <Page title={say("apr.title")}>
      <Tabs at="approval" say={say} />
      <p className={s.muted}>{say("apr.intro")}</p>
      <Card as="section" pad="md" container labelledBy="apr-budgets">
        <div className={s.stack}>
          <SectionHeader id="apr-budgets" title={say("apr.budgets")} />
          {x.budgets.length === 0 && <Empty compact
            title={say("apr.none")} />}
          <ul className={s.rows}>
            {x.budgets.map((v) => {
              const href = hrefOf("budgets", "plan", v.id);
              return (
                <li key={v.id} className={s.row} onClick={rowClick(href)}>
                  <div className={s.rowMain}>
                    <a href={href}><strong>{say("plan.heading", {
                      year: v.year, version: v.version })}</strong></a>
                    <span className={s.muted}>{say("plan.preparedBy", {
                      name: bud.who(v.by), day: bud.day(v.on) })}</span>
                  </div>
                  <div className={s.rowSide}>
                    <Status state="waiting" word={say("bs.waiting")} />
                    <Amt n={budgetTotal(visibleCells(v.cells,
                      bud.payOk))} />
                  </div>
                </li>);
            })}
          </ul>
          {mineWaiting.length > 0 && <p className={s.muted}>
            {say("apr.mine", { n: mineWaiting.length })}</p>}
        </div>
      </Card>
      <Card as="section" pad="md" container labelledBy="apr-reasons">
        <div className={s.stack}>
          <SectionHeader id="apr-reasons" title={say("apr.reasons")} />
          {x.reasons.length === 0 && <Empty compact
            title={say("apr.noReasons")} />}
          <ul className={s.rows}>
            {x.reasons.map((r) => (
              <li key={r.id} className={s.row}>
                <div className={s.rowMain}>
                  <a href={hrefOf("budgets", "actual", "reason", r.cc,
                    r.account)}>{bud.ccName(r.cc)}, {bud.acctName(r.account)}
                  </a>
                  <span>{r.text}</span>
                  <span className={s.muted}>{say("rsn.by", {
                    name: bud.who(r.by), day: bud.day(r.on),
                    period: r.period })}</span>
                </div>
                {maySign(bud.seat) && (
                  <div className={s.rowActions}>
                    <button type="button" className={`${b.btn} ${b.primary}`}
                      onClick={() => decide(r.id, "sign-off")}>
                      {say("act.signOff")}</button>
                    <button type="button"
                      className={`${b.btn} ${b.secondary}`}
                      onClick={() => decide(r.id, "decline")}>
                      {say("act.decline")}</button>
                  </div>)}
              </li>))}
          </ul>
        </div>
      </Card>
      <Rules bud={bud} />
    </Page>
  );
}

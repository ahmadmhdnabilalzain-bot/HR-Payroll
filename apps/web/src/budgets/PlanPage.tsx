import { useState } from "react";
import { Explainable } from "../components/explain";
import { hrefOf, navigate } from "../demo/route";
import b from "../ui/button.module.css";
import { DeclineControl } from "../ui/decline/DeclineControl";
import { DeclineReason } from "../ui/decline/DeclineReason";
import { useToast } from "../ui/Toast";
import { Amt, crumb, Page, Status, Tabs } from "./Bits";
import { mayWork, maySign } from "./access";
import { budgetTotal, totalsByAccount, totalsByCc, visibleCells }
  from "./calc";
import { working, type Part } from "./explain";
import type { Row } from "./model";
import { CcEditor } from "./PlanGrid";
import { PlanTable } from "./PlanTable";
import type { Bud } from "./useBud";
import { budgetOf, openOf, type BudgetView } from "./world";
import s from "./budgets.module.css";

const lastYear = (bud: Bud, year: number): Record<string, Row> | null =>
  bud.w.find((x) => x.year === year - 1 &&
    (x.state === "signed-off" || x.state === "superseded"))?.cells ?? null;

/** The totals of a budget: per cost centre and per account, each with
 * the working behind it. Pay accounts are left out for a seat without
 * the view-pay-cost permission, and the page says so. */
function Totals(p: { bud: Bud; v: BudgetView; cells: Record<string, Row>;
  pick: (cc: string) => void }) {
  const { bud, v, cells } = p;
  const { say } = bud;
  const parts = (by: "cc" | "account", key: string): Part[] =>
    Object.entries(cells).flatMap(([k, r]) => {
      const i = k.lastIndexOf("|");
      const [c, a] = [k.slice(0, i), k.slice(i + 1)];
      const hit = by === "cc" ? c === key : a === key;
      return hit ? [{ text: by === "cc" ? bud.acctName(a) : bud.ccName(c),
        fils: r.reduce((x, n) => x + n, 0), op: "add" as const }] : [];
    });
  const show = (by: "cc" | "account", key: string, name: string,
    n: number) => (
    <Explainable explanation={working({ id: `bud:${v.id}:${by}:${key}`,
      title: say(by === "cc" ? "ex.ccTitle" : "ex.acctTitle"),
      subject: name, summary: say("ex.totalSummary"),
      result: say("ex.total"), parts: parts(by, key),
      rule: say("ex.ruleTotal"), scope: say("ex.scope"),
      from: say("ex.fromBudget") })}><Amt n={n} /></Explainable>);
  return (
    <div className={s.grid2}>
      <div>
        <h2 className={s.h2}>{say("tot.byCc")}</h2>
        <ul className={s.rows}>
          {[...totalsByCc(cells)].sort(([x], [y]) => x.localeCompare(y))
            .map(([cc, n]) => (
              <li key={cc} className={s.row}>
                <div className={s.rowMain}>
                  <button type="button" className={`${b.btn} ${b.quiet}`}
                    onClick={() => p.pick(cc)}>{bud.ccName(cc)}</button>
                </div>
                <div className={s.rowSide}>{show("cc", cc, bud.ccName(cc),
                  n)}</div>
              </li>))}
        </ul>
      </div>
      <div>
        <h2 className={s.h2}>{say("tot.byAcct")}</h2>
        <ul className={s.rows}>
          {[...totalsByAccount(cells)].sort(([x], [y]) => x.localeCompare(y))
            .map(([a, n]) => (
              <li key={a} className={s.row}>
                <div className={s.rowMain}>{bud.acctName(a)}</div>
                <div className={s.rowSide}>{show("account", a,
                  bud.acctName(a), n)}</div>
              </li>))}
        </ul>
      </div>
    </div>
  );
}

function Decide(p: { bud: Bud; v: BudgetView }) {
  const { bud, v } = p;
  const { say } = bud;
  const toast = useToast();
  const signOff = (): void => {
    bud.act({ type: "bud-decide", id: v.id, verdict: "sign-off",
      by: bud.me, on: bud.today });
    toast.show(say("act.signedOff"));
  };
  const declineWith = (reason: string): void => {
    bud.act({ type: "bud-decide", id: v.id, verdict: "decline",
      by: bud.me, on: bud.today, reason });
    toast.show(say("act.declined"));
  };
  return (
    <div className={s.form}>
      <div className={s.actions}>
        <button type="button" className={`${b.btn} ${b.primary}`}
          onClick={signOff}>{say("act.signOff")}</button>
        <DeclineControl label={say("act.decline")}
          className={`${b.btn} ${b.secondary}`}
          title={say("act.declineTitle")}
          submitLabel={say("act.declineSubmit")}
          onDecline={declineWith} />
      </div>
    </div>
  );
}

function Actions(p: { bud: Bud; v: BudgetView }) {
  const { bud, v } = p;
  const { say, me } = bud;
  const toast = useToast();
  const mine = v.by === me && !v.seeded;
  const open = openOf(bud.w, v.year);
  const go = (a: Parameters<Bud["act"]>[0], key: "act.sent" |
    "act.takenBack" | "act.discarded"): void => {
    bud.act(a);
    toast.show(say(key));
  };
  if (v.state === "draft" && mine) {
    return (
      <div className={s.actions}>
        <button type="button" className={`${b.btn} ${b.primary}`}
          disabled={Object.keys(v.cells).length === 0}
          onClick={() => go({ type: "bud-submit", id: v.id, by: me },
            "act.sent")}>{say("act.send")}</button>
        <button type="button" className={`${b.btn} ${b.quiet}`}
          onClick={() => { go({ type: "bud-discard", id: v.id, by: me },
            "act.discarded"); navigate("budgets", "plan"); }}>
          {say("act.discard")}</button>
      </div>);
  }
  if (v.state === "waiting" && v.submittedBy === me) {
    return (
      <div className={s.actions}>
        <p className={s.muted}>{say("act.waitingNote", {
          name: bud.who(v.by) })}</p>
        <button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={() => go({ type: "bud-takeback", id: v.id, by: me },
            "act.takenBack")}>{say("act.takeBack")}</button>
      </div>);
  }
  if (v.state === "waiting" && maySign(bud.seat) && v.by !== me) {
    return <Decide bud={bud} v={v} />;
  }
  if (v.state === "signed-off" && mayWork(bud.seat)) {
    return open === undefined ? (
      <div className={s.actions}>
        <button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={() => { const id = `bud-${bud.state.budgets.next.budget}`;
            bud.act({ type: "bud-new", year: v.year, by: me,
              on: bud.today });
            toast.show(say("plan.started"));
            navigate("budgets", "plan", id); }}>
          {say("act.newVersion")}</button>
        <span className={s.muted}>{say("act.newVersionNote")}</span>
      </div>) : (
      <p className={s.muted}>{say("plan.openExists", { year: v.year,
        version: open.version })} <a href={hrefOf("budgets", "plan",
        open.id)}>{say("plan.openIt")}</a></p>);
  }
  return null;
}

/** `#/budgets/plan/<id>`: one budget version, its lines and its state. */
export function PlanPage(p: { bud: Bud; id: string }) {
  const { bud } = p;
  const { say } = bud;
  const v = budgetOf(bud.w, p.id);
  const [cc, setCc] = useState(bud.ccs[0]?.key ?? "");
  if (v === undefined) {
    return <Page title={say("plan.title")}>
      <Tabs at="plan" say={say} />
      {crumb(bud, "plan.back", ["plan"])}
      <p className={s.muted}>{say("plan.gone")}</p></Page>;
  }
  const cells = visibleCells(v.cells, bud.payOk);
  const edit = v.state === "draft" && v.by === bud.me && !v.seeded &&
    mayWork(bud.seat);
  return (
    <Page title={say("plan.heading", { year: v.year, version: v.version })}>
      <Tabs at="plan" say={say} />
      {crumb(bud, "plan.back", ["plan"])}
      <p><Status state={v.state} word={say(`bs.${v.state}`)} /></p>
      <p className={s.muted}>{say("plan.preparedBy", { name: bud.who(v.by),
        day: bud.day(v.on) })}{v.decidedBy === null ? "" :
        ` ${say(v.state === "declined" ? "plan.declinedBy"
          : "plan.signedBy", { name: bud.who(v.decidedBy),
          day: bud.day(v.decidedOn) })}`}</p>
      <DeclineReason reason={v.decideReason === "" ? null
        : v.decideReason} className={s.note ?? ""} />
      {v.state === "superseded" && <p className={s.honest}>
        {say("plan.superseded")}</p>}
      {v.state === "signed-off" && <p className={s.honest}>
        {say("plan.readOnly")}</p>}
      {!bud.payOk && <p className={s.honest}>{say("plan.noPay")}</p>}
      <p className={s.muted}>{say("tot.grand")} <Amt n={budgetTotal(cells)} />
      </p>
      <Actions bud={bud} v={v} />
      <Totals bud={bud} v={v} cells={cells} pick={setCc} />
      <h2 className={s.h2}>{say("grid.title")}</h2>
      <label className={s.field}>{say("grid.cc")}
        <select value={cc} onChange={(e) => setCc(e.target.value)}>
          {bud.ccs.map((c) => <option key={c.key} value={c.key}>
            {bud.ccName(c.key)}</option>)}
        </select></label>
      {edit ? <CcEditor key={`${v.id}:${cc}`} bud={bud} b={v} cc={cc}
        last={lastYear(bud, v.year)} />
        : <PlanTable bud={bud} id={v.id} cc={cc} cells={cells} />}
    </Page>
  );
}

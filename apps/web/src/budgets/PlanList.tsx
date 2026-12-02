import { useState } from "react";
import { hrefOf, navigate } from "../demo/route";
import { rowClick } from "../ui/rowClick";
import b from "../ui/button.module.css";
import { useToast } from "../ui/Toast";
import { Card } from "../ui/kit";
import { Amt, Page, Status, Tabs } from "./Bits";
import { mayWork } from "./access";
import { budgetTotal, visibleCells } from "./calc";
import type { BudgetState } from "./model";
import type { Bud } from "./useBud";
import { openOf } from "./world";
import s from "./budgets.module.css";

const FILTERS: ("all" | BudgetState)[] = ["all", "draft", "waiting",
  "signed-off", "superseded", "declined"];

/** `#/budgets/plan`: every budget version, and start a new one. */
export function PlanList(p: { bud: Bud }) {
  const { bud } = p;
  const { say, w, state, year } = bud;
  const toast = useToast();
  const [filter, setFilter] = useState<"all" | BudgetState>("all");
  const [pick, setPick] = useState(year);
  const rows = w.filter((x) => filter === "all" || x.state === filter);
  const open = openOf(w, pick);
  const start = (): void => {
    const id = `bud-${state.budgets.next.budget}`;
    bud.act({ type: "bud-new", year: pick, by: bud.me, on: bud.today });
    toast.show(say("plan.started"));
    navigate("budgets", "plan", id);
  };
  return (
    <Page title={say("plan.title")}>
      <Tabs at="plan" say={say} />
      <p className={s.muted}>{say("plan.intro")}</p>
      <Card pad="md" informational>
        <p className={s.muted}>{say("plan.hiring")}</p>
      </Card>
      {mayWork(bud.seat) && (
        <Card pad="md" container>
          <div className={s.form}>
            <label className={s.field}>{say("plan.year")}
              <select value={pick}
                onChange={(e) => setPick(Number(e.target.value))}>
                {[year, year + 1].map((y) => <option key={y} value={y}>{y}
                </option>)}
              </select></label>
            {open !== undefined && (
              <p className={s.muted}>{say("plan.openExists", {
                year: pick, version: open.version })} <a href={hrefOf(
                "budgets", "plan", open.id)}>{say("plan.openIt")}</a></p>)}
            <div className={s.actions}>
              <button type="button" className={`${b.btn} ${b.primary}`}
                disabled={open !== undefined} onClick={start}>
                {say("plan.start")}</button>
            </div>
          </div>
        </Card>)}
      <div className={b.seg} role="group" aria-label={say("plan.filter")}>
        {FILTERS.map((f) => (
          <button key={f} type="button" aria-pressed={filter === f}
            className={b.segItem}
            onClick={() => setFilter(f)}>{say(`bs.${f}`)}</button>))}
      </div>
      <Card pad="md" container>
        <div className={s.stack}>
          {rows.length === 0 && <p className={s.muted}>{say("plan.none")}</p>}
          <ul className={s.rows}>
            {rows.map((x) => {
              const href = hrefOf("budgets", "plan", x.id);
              return (
                <li key={x.id} className={s.row} onClick={rowClick(href)}>
                  <div className={s.rowMain}>
                    <a href={href}><strong>{say("plan.heading", {
                      year: x.year, version: x.version })}</strong></a>
                    <span className={s.muted}>{say("plan.preparedBy", {
                      name: bud.who(x.by), day: bud.day(x.on) })}</span>
                  </div>
                  <div className={s.rowSide}>
                    <Status state={x.state} word={say(`bs.${x.state}`)} />
                    <Amt n={budgetTotal(visibleCells(x.cells,
                      bud.payOk))} />
                  </div>
                </li>);
            })}
          </ul>
        </div>
      </Card>
    </Page>
  );
}

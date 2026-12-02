import { Suspense } from "react";
import { hrefOf } from "../demo/route";
import type { ViewProps } from "../kernel/ui";
import { Card, SectionHeader, StatTile } from "../ui/kit";
import { Loading } from "../ui/templates";
import { ActualPage } from "./ActualPage";
import { ApprovalPage } from "./ApprovalPage";
import { Page, Tabs } from "./Bits";
import { PlanList } from "./PlanList";
import { PlanPage } from "./PlanPage";
import { ReasonPage } from "./ReasonPage";
import { useBud, type Bud } from "./useBud";
import { waitingFor, missingNow } from "./work";
import { inForce } from "./world";
import s from "./budgets.module.css";

function Overview(p: { bud: Bud }) {
  const { bud } = p;
  const { say, w } = bud;
  const mine = waitingFor(bud.state, bud.me);
  const live = inForce(w, bud.year);
  const tiles: [string, string, string[], string][] = [
    [say("ov.inForce"), live === undefined ? "-" : say("plan.heading", {
      year: live.year, version: live.version }), ["plan"],
    say("ov.inForceNote")],
    [say("ov.versions"), String(w.length), ["plan"], say("ov.versionsNote")],
    [say("ov.waiting"), String(mine.budgets.length + mine.reasons.length),
      ["approval"], say("ov.waitingNote")],
    [say("ov.missing"), String(missingNow(bud.data, bud.state)),
      ["actual"], say("ov.missingNote")],
  ];
  return (
    <Page title={say("ov.title")}>
      <Tabs at="" say={say} />
      <p className={s.muted}>{say("ov.intro")}</p>
      <ul className={s.tiles}>
        {tiles.map(([label, n, rest, note]) => (
          <li key={label} className={s.tileItem}>
            <StatTile label={label} value={n} sub={note} ariaLabel={label}
              href={hrefOf("budgets", ...rest)} />
          </li>))}
      </ul>
      <Card as="section" pad="md" informational labelledBy="bud-steps">
        <SectionHeader id="bud-steps" title={say("ov.steps")} />
        <ol className={s.checks}>
          {(["ov.s1", "ov.s2", "ov.s3", "ov.s4", "ov.s5"] as const)
            .map((k) => <li key={k}>{say(k)}</li>)}
        </ol>
      </Card>
      <Card pad="md" informational>
        <p className={s.muted}>{say("ov.honest")}</p>
      </Card>
    </Page>
  );
}

function Routed(p: { bud: Bud; rest: string[] }) {
  const { bud } = p;
  const [a, b, c, d] = p.rest;
  if (a === "plan") {
    return b === undefined ? <PlanList bud={bud} />
      : <PlanPage bud={bud} id={b} />;
  }
  if (a === "actual") {
    if (b === "reason" && c !== undefined && d !== undefined) {
      return <ReasonPage bud={bud} cc={c} account={d} />;
    }
    return <ActualPage bud={bud} cc={b} />;
  }
  if (a === "approval") return <ApprovalPage bud={bud} />;
  return <Overview bud={bud} />;
}

/** `#/budgets/...`: the one view of the module; it guards the seat. */
export function BudgetsView(p: ViewProps) {
  const bud = useBud();
  if (!bud.allowed) {
    return <Page title={bud.say("na.title")}>
      <p className={s.muted}>{bud.say("na.body")}</p></Page>;
  }
  return (
    <Suspense fallback={<Loading label={bud.say("loading")} page />}>
      <Routed bud={bud} rest={p.rest} />
    </Suspense>
  );
}

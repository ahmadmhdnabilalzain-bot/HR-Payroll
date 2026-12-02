import type { ReactNode } from "react";
import { Explainable } from "../components/explain";
import { hrefOf } from "../demo/route";
import { Amt, Page, Panel, Tabs } from "./bits";
import { StatTile } from "../ui/kit";
import { forecastExplain } from "./pipe-util";
import type { Crm } from "./useCrm";
import type { WordKey } from "./words";
import { forecastOf, nudgeQueue, quotesWaiting, renewalsDue } from "./world";
import s from "./crm.module.css";

const STEPS = ["core.ov.s1", "core.ov.s2", "core.ov.s3", "core.ov.s4",
  "core.ov.s5"] as const satisfies readonly WordKey[];

interface Tile { key: string; label: string; value: ReactNode;
  rest: string[]; note: string }

/** The module's front page: the figures that matter, each a link. */
export function Overview(p: { crm: Crm }) {
  const { crm } = p;
  const { say, w, tpl, today } = crm;
  const f = forecastOf(w, tpl);
  const fresh = w.leads.filter((l) => l.state === "new" ||
    l.state === "working").length;
  const waiting = quotesWaiting(w, crm.me, crm.seat).length;
  const due = renewalsDue(w, today).length;
  const nudges = nudgeQueue(w, tpl, today).length;
  const tiles: Tile[] = [
    { key: "pipeline", label: say("core.ov.pipeline"),
      value: <Amt n={f.openValue} />, rest: ["pipeline"],
      note: say("core.ov.pipelineNote", { n: f.openCount }) },
    { key: "forecast", label: say("core.ov.forecast"),
      value: <Explainable explanation={forecastExplain(crm, w.opps,
        "crm-ov-forecast", say("core.ov.forecast"))}>
        <Amt n={f.weighted} /></Explainable>, rest: ["reports",
        "forecast"], note: say("core.ov.forecastNote") },
    { key: "leads", label: crm.word("leads", true), value: fresh,
      rest: ["leads"], note: say("core.ov.leadsNote", { n: fresh }) },
    { key: "quotes", label: say("core.ov.quotes", {
      quotes: crm.word("quotes", true) }), value: waiting,
    rest: ["quotes"], note: say("core.ov.quotesNote") },
    { key: "renewals", label: say("core.ov.renewals",
      { renewals: crm.word("renewals", true) }), value: due,
    rest: ["renewals"], note: say("core.ov.renewalsNote") },
    { key: "nudges", label: say("core.ov.nudges"), value: nudges,
      rest: ["nudges"], note: say("core.ov.nudgesNote") },
  ];
  return (
    <Page title={say("core.ov.title")}>
      <Tabs at="" />
      <p className={s.muted}>{say("core.ov.intro",
        { template: crm.label(tpl.name) })}</p>
      <div className={s.figures}>
        {tiles.map((t) => (
          <StatTile key={t.key} value={t.value} sub={t.note}
            label={<a href={hrefOf("crm", ...t.rest)}>{t.label}</a>} />))}
      </div>
      <p className={s.muted}>{say("core.ov.access",
        { access: say(`core.access.${crm.access}` as WordKey) })}</p>
      <Panel title={say("core.ov.steps")}>
        <ol className={s.steps}>
          {STEPS.map((k) => <li key={k}>{say(k)}</li>)}
        </ol>
      </Panel>
      <p className={s.honest}>{say("core.ov.honest")}</p>
    </Page>
  );
}

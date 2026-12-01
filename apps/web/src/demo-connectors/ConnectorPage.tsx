import { fils } from "@payroll/engine";
import { ExplainLink } from "../components/explain";
import { oppPort, pipelineOf } from "../kernel/opp-port";
import { useLocale } from "../i18n/LocaleProvider";
import { Page } from "../ledger/bits";
import { TASKS_HREF } from "../tasks/model";
import b from "../ui/button.module.css";
import { Money } from "../ui/Money";
import { RowChevron, RowLink } from "../ui/RowLink";
import { PageFoot, PageHead } from "../ui/templates";
import type { Connector, IssueStatus } from "./connector";
import { countsExplain, valueExplain, type ValueLine } from "./explain";
import { Notice } from "./ListPage";
import type { RunLog } from "./state";
import { useDc, type DcApi } from "./useDc";
import type { WordKey } from "./words";
import l from "../ledger/ledger.module.css";
import s from "./demo-connectors.module.css";

const COUNTS = ["created", "updated", "skipped", "failed"] as const;

/** `#/demo-connectors/<id>`: the run button, the last run, the records. */
export function ConnectorPage(p: { connector: Connector }) {
  const dc = useDc();
  const { say } = dc;
  const c = p.connector;
  const name = dc.nameOf(c);
  const last = dc.runs(c.id)[0];
  const here = `#/demo-connectors/${c.id}`;
  return (
    <Page>
      <PageHead title={name} lede={say(`c.lede.${c.target}` as WordKey)}
        badge={<span className={s.tag}>{say("tag")}</span>}
        back={{ label: say("c.back"), href: "#/demo-connectors" }} />
      <section className={l.card} aria-label={say("c.runTitle")}>
        <h2 className={l.h2}>{say("c.runTitle")}</h2>
        <Notice />
        <p className={l.note}>{say("c.runLede")}</p>
        {!dc.mayAct && <p className={l.note}>{say("c.readOnly")}</p>}
        <div className={l.acts}>
          <button type="button" className={`${b.btn} ${b.primary}`}
            disabled={!dc.mayAct} onClick={() => dc.run(c)}>
            {say("c.run")}</button>
          <a className={`${b.btn} ${b.secondary}`} href={`${here}/map`}>
            {say("c.mapLink")}</a>
          <a className={`${b.btn} ${b.secondary}`} href={`${here}/runs`}>
            {say("c.runsLink")}</a>
        </div>
      </section>
      <LastRun dc={dc} c={c} name={name} last={last} />
      {c.target === "pipe" ? <Opportunities dc={dc} c={c} name={name} />
        : <Issues dc={dc} c={c} />}
      <PageFoot />
    </Page>
  );
}

function LastRun(p: { dc: DcApi; c: Connector; name: string;
  last: RunLog | undefined }) {
  const { dc, last } = p;
  const { say } = dc;
  return (
    <section className={l.card} aria-label={say("c.lastTitle")}>
      <h2 className={l.h2}>{say("c.lastTitle")}</h2>
      {last === undefined ? <p className={l.note}>{say("c.lastNone")}</p> : (
        <div role="status">
          <p className={l.note}>{say("c.lastOn", { date: dc.day(last.on),
            name: dc.name(last.by) })}</p>
          <ul className={s.tiles}>
            {COUNTS.map((k) => (
              <li key={k} className={s.tile}>
                <span className={s.tileLabel}>{say(`t.${k}`)}</span>
                <span className={s.figure}>{last[k]}</span>
                <ExplainLink explanation={countsExplain(say, p.name, last,
                  k)}>{say("x.link")}</ExplainLink>
              </li>))}
          </ul>
          <p className={l.note}>{say("t.rows", { n: last.rows })}</p>
          <a className={s.sub} href={`#/demo-connectors/${p.c.id}/runs`}>
            {say("c.runsLink")}</a>
        </div>)}
    </section>
  );
}

function Opportunities(p: { dc: DcApi; c: Connector; name: string }) {
  const { dc, c } = p;
  const { say } = dc;
  const { lang } = useLocale();
  const pipe = pipelineOf(dc.state);
  const opps = pipe.rows.map((o) => ({ id: o.id, name: o.name,
    value: o.amountFils, stage: o.stage }));
  const ids = Object.entries(dc.state.demoConnLinks).filter(([k]) =>
    k.startsWith(`${c.id}|`)).map(([, v]) => v);
  const rows = ids.flatMap((id) => opps.filter((o) => o.id === id));
  const lines: ValueLine[] = rows.map((o) => ({ ref: o.id, name: o.name,
    value: o.value }));
  const total = rows.reduce((a, o) => a + o.value, 0);
  return (
    <section className={l.card} aria-label={say("c.keptTitle.pipe")}>
      <h2 className={l.h2}>{say("c.keptTitle.pipe")}</h2>
      {rows.length === 0 ? <p className={l.note}>{say("c.keptNone")}</p>
        : (
          <>
            <div className={s.tile}>
              <span className={s.tileLabel}>{say("c.keptTotal")}</span>
              <span className={s.figure}>
                <Money value={fils(BigInt(total))} tween={false} /></span>
              <ExplainLink explanation={valueExplain(say, p.name, lines)}>
                {say("x.link")}</ExplainLink>
            </div>
            <ul className={s.list}>
              {rows.map((o) => (
                <li key={o.id}>
                  <RowLink href={oppPort()?.href(o.id) ?? "#"}
                    className={`${s.item} ${s.runItem}`}
                    label={say("c.keptOpen.pipe", { ref: o.name })}>
                    <span className={s.stack}>
                      <span className={s.name}>{o.name}</span>
                      <span className={s.sub}>{say("c.stage", { stage:
                        pipe.stages.find((x) => x.id === o.stage)
                          ?.label[lang] ?? o.stage })}</span>
                      <span><Money value={fils(BigInt(o.value))}
                        tween={false} /></span>
                    </span>
                    <RowChevron />
                  </RowLink>
                </li>))}
            </ul>
          </>)}
    </section>
  );
}

function Issues(p: { dc: DcApi; c: Connector }) {
  const { dc, c } = p;
  const { say } = dc;
  const batch = c.fetch(dc.today);
  const rows = batch.kind === "issues" ? batch.rows : [];
  const linked = rows.flatMap((r) => {
    const id = dc.state.demoConnLinks[`${c.id}|${r.ext}`];
    const task = dc.state.tasksMade.find((t) => t.id === id);
    return id === undefined || task === undefined ? [] : [{ r, task }];
  });
  return (
    <section className={l.card} aria-label={say("c.keptTitle.tasks")}>
      <h2 className={l.h2}>{say("c.keptTitle.tasks")}</h2>
      {linked.length === 0 ? <p className={l.note}>{say("c.keptNone")}</p>
        : (
          <ul className={s.list}>
            {linked.map(({ r, task }) => {
              const done = task.status === "done" ||
                dc.state.tasksDone.includes(task.id);
              const issue: IssueStatus = dc.state.demoConnRemote[
                `${c.id}|${r.ext}`] ?? r.status;
              return (
                <li key={r.ext}>
                  <RowLink href={TASKS_HREF}
                    className={`${s.item} ${s.runItem}`}
                    label={say("c.keptOpen.tasks", { ref: r.key })}>
                    <span className={s.stack}>
                      <span className={s.name}>{task.title}</span>
                      <span className={s.sub}>
                        {say("c.issueIs", { status: say(`s.${issue}`) })}
                        {" · "}{say(done ? "c.taskDone" : "c.taskOpen")}
                      </span>
                    </span>
                    <RowChevron />
                  </RowLink>
                </li>);
            })}
          </ul>)}
    </section>
  );
}

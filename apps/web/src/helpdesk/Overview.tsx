import type { ReactNode } from "react";
import { Card, SectionHeader, StatTile } from "../ui/kit";
import { deskHref, DemoClock, Empty, Page, span, Tabs } from "./bits";
import { figures } from "./overview-data";
import { Fig, ofText } from "./report-bits";
import { tenths } from "./report-data";
import type { Desk } from "./useDesk";
import type { WordKey } from "./words";
import h from "./helpdesk.module.css";
import s from "./reports.module.css";

const HOW = ["ov.how.1", "ov.how.2", "ov.how.3", "ov.how.4", "ov.how.5",
  "ov.how.6", "ov.how.7", "ov.how.8"] as const satisfies
  readonly WordKey[];

interface Tile { key: string; label: string; ids: string[]; note: string;
  rule: string; value?: string }

/** The module's front page: the figures that matter, each a link. */
export function Overview(p: { desk: Desk }) {
  const { desk } = p;
  const { say } = desk;
  const x = figures(desk.w, desk.settings, desk.now, desk.me, desk.sees);
  const avg = x.sat.avgTenths === null ? say("ov.sat.none")
    : say("rep.sat.outOf", { avg: tenths(x.sat.avgTenths) });
  const tiles: Tile[] = [
    { key: "open", label: say("ov.t.open"), ids: x.open,
      note: say("ov.n.open"), rule: say("ov.r.open") },
    { key: "unassigned", label: say("core.unassigned"), ids: x.unassigned,
      note: say("ov.n.unassigned"), rule: say("ov.r.unassigned") },
    { key: "mine", label: say("ov.t.mine"), ids: x.mine,
      note: say("ov.n.mine"), rule: say("ov.r.mine") },
    { key: "warning", label: say("core.sla.warning"), ids: x.warning,
      note: say("ov.n.warning"), rule: say("ov.r.warning",
        { pct: desk.settings.warnPct }) },
    { key: "late", label: say("core.sla.breached"), ids: x.late,
      note: say("ov.n.late"), rule: say("ov.r.late") },
    { key: "waiting", label: say("core.st.pending"), ids: x.waiting,
      note: say("ov.n.waiting"), rule: say("ov.r.waiting") },
    { key: "resolved", label: say("ov.t.resolved"), ids: x.resolved,
      note: say("ov.n.resolved"), rule: say("ov.r.resolved") },
  ];
  const sat = ofText(desk, x.sat.answered.length, x.sat.asked.length);
  const figure = (t: Tile, shown: string | undefined): ReactNode =>
    <Fig desk={desk} {...(shown === undefined ? {} : { text: shown })}
      why={{ id: `ov-${t.key}`, title: t.label, subject: say("core.title"),
        ids: t.ids, rules: [t.rule], result: shown === undefined
          ? { kind: "count", n: t.ids.length, text: say("rep.ex.tickets",
            { n: t.ids.length }) } : { kind: "text", text: shown } }} />;
  return (
    <Page title={say("core.title")}>
      <Tabs at="" />
      <DemoClock />
      <p className={h.muted}>{say("ov.lede")}</p>
      <ul className={h.tiles}>
        {tiles.map((t) => (
          <li key={t.key}>
            <StatTile label={<a className={s.link}
              href={deskHref("tickets")}>{t.label}</a>}
              value={figure(t, undefined)} sub={t.note} />
          </li>))}
        <li>
          <StatTile label={<a className={s.link}
            href={deskHref("reports", "satisfaction")}>{say("ov.t.sat")}
          </a>} value={figure({ key: "sat",
            label: say("ov.t.sat"), ids: x.sat.answered, note: "",
            rule: say("rep.sat.rule") }, avg)}
            sub={say("ov.n.sat", { x: sat })} />
        </li>
      </ul>
      <Card pad="md">
      <SectionHeader level={2} id="ov-queues" title={say("ov.q.title")} />
      {x.queues.length === 0 ? <Empty text={say("ov.q.empty")} /> : (
        <div className={h.scroll} role="region" tabIndex={0}
          aria-label={say("ov.q.title")}>
          <table className={h.table}>
            <thead><tr><th scope="col">{say("rep.c.queue")}</th>
              <th scope="col" className={h.num}>{say("rep.c.open")}</th>
              <th scope="col" className={h.num}>{say("core.sla.breached")}
              </th>
              <th scope="col" className={h.num}>{say("ov.q.oldest")}</th>
            </tr></thead>
            <tbody>{x.queues.map((q) => {
              const name = desk.queueName(q.queueId);
              const f = (k: string, ids: string[], rule: string) =>
                <Fig desk={desk} why={{ id: `ov-q-${q.queueId}-${k}`,
                  title: name, subject: say("ov.q.title"), ids,
                  rules: [rule], result: { kind: "count", n: ids.length,
                    text: say("rep.ex.tickets", { n: ids.length }) } }} />;
              return (
                <tr key={q.queueId}>
                  <td><a className={s.link} href={deskHref("tickets",
                    "queue", q.queueId)}>{name}</a></td>
                  <td className={h.num}>{f("open", q.open,
                    say("ov.r.open"))}</td>
                  <td className={h.num}>{f("late", q.late,
                    say("ov.r.late"))}</td>
                  <td className={h.num}>{q.oldest === null ? "-"
                    : span(desk, q.oldest)}</td>
                </tr>);
            })}</tbody>
          </table>
        </div>)}
      </Card>
      <p className={h.muted}>{say("ov.my")} <a className={s.link}
        href={deskHref("my")}>{say("core.tab.my")}</a></p>
      <Card as="section" labelledBy="ov-how" pad="md">
        <SectionHeader level={2} id="ov-how" title={say("ov.how.title")} />
        <ol className={h.steps}>
          {HOW.map((k) => <li key={k}>{say(k)}</li>)}
        </ol>
      </Card>
      <Card variant="flat" pad="sm" informational>
        <p className={h.muted}>{say("core.honest")}</p>
      </Card>
    </Page>
  );
}

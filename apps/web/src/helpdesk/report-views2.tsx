import { BarRow, Fig, Grid, minText, ofText, TicketLink,
  type Built } from "./report-bits";
import { firstResponse, satisfaction, tenths, workload, type Filter,
  type FrRow } from "./report-data";
import { ticketOf } from "./world";
import type { Desk } from "./useDesk";
import type { WordKey } from "./words";
import h from "./helpdesk.module.css";
import s from "./reports.module.css";

const cnt = (desk: Desk, n: number) => ({ kind: "count" as const, n,
  text: desk.say("rep.ex.tickets", { n }) });

/** Average and median working minutes to the first answer. */
export function buildFirst(desk: Desk, f: Filter): Built {
  const { say } = desk;
  const r = firstResponse(desk.w, f, desk.settings);
  const name = say("rep.first.name");
  const cell = (set: string, x: FrRow, label: string, col: string,
    v: number | null) => <Fig desk={desk} text={minText(desk, v)} why={{
    id: `rep-fr-${set}-${x.key || "all"}-${col}`, title: name,
    subject: `${label} · ${col}`, ids: x.ids, rules: [say("rep.first.rule")],
    result: { kind: "text", text: minText(desk, v) } }} />;
  const head = (first: string) => [first, say("rep.c.tickets"),
    say("rep.c.avg"), say("rep.c.median")];
  const sets = [
    { id: "q", title: say("rep.first.byQueue"), first: say("rep.c.queue"),
      rows: [...r.byQueue.map((x) => ({ x, label: desk.queueName(x.key) })),
        { x: r.total, label: say("rep.total") }] },
    { id: "p", title: say("rep.first.byPriority"),
      first: say("rep.c.priority"),
      rows: [...r.byPriority.map((x) => ({ x, label:
        say(`core.pr.${x.key}` as WordKey) })),
      { x: r.total, label: say("rep.total") }] }];
  return {
    empty: r.total.ids.length === 0,
    tables: sets.map((t) => ({ title: t.title, columns: head(t.first),
      rows: t.rows.map((l) => [l.label, l.x.ids.length,
        minText(desk, l.x.avg), minText(desk, l.x.median)]) })),
    body: (<>
      <p className={h.muted}>{say("rep.first.rule")}</p>
      {sets.map((t) => <Grid key={t.id} title={t.title}
        head={head(t.first)} rows={t.rows.map((l) => [l.label,
          l.x.ids.length, cell(t.id, l.x, l.label, say("rep.c.avg"),
            l.x.avg), cell(t.id, l.x, l.label, say("rep.c.median"),
            l.x.median)])} />)}
    </>) };
}

/** Answered of asked, the average, the scores and the low comments. */
export function buildSat(desk: Desk, f: Filter): Built {
  const { say } = desk;
  const r = satisfaction(desk.w, f);
  const name = say("rep.sat.name");
  const rule = [say("rep.sat.rule")];
  const avg = r.avgTenths === null ? "-" : say("rep.sat.outOf",
    { avg: tenths(r.avgTenths) });
  const asked = ofText(desk, r.answered.length, r.asked.length);
  const max = Math.max(1, ...r.dist.map((x) => x.length));
  const low = r.low.map((id) => ticketOf(desk.w, id)!);
  const score = (n: number): string => say("rep.sat.score", { n });
  const dist = { title: say("rep.sat.dist"),
    columns: [say("rep.c.score"), say("rep.c.tickets")],
    rows: r.dist.map((x, i) => [score(i + 1), x.length]) };
  const lows = { title: say("rep.sat.low"),
    columns: [say("rep.c.ticket"), say("rep.c.score"),
      say("rep.c.comment")],
    rows: low.map((t) => [t.ref, t.survey?.score ?? 0,
      t.survey?.comment ?? ""]) };
  return {
    empty: r.asked.length === 0, tables: [dist, lows],
    body: (<>
      <p className={h.muted}>{rule[0]}</p>
      <dl className={s.facts}>
        <div className={s.fact}><dt>{say("rep.sat.answered")}</dt>
          <dd className={s.factNum}><Fig desk={desk} text={asked} why={{
            id: "rep-sat-answered", title: name, subject: asked,
            ids: r.asked, rules: rule, result: { kind: "text",
              text: asked } }} /></dd></div>
        <div className={s.fact}><dt>{say("rep.sat.avg")}</dt>
          <dd className={s.factNum}><Fig desk={desk} text={avg} why={{
            id: "rep-sat-avg", title: name, subject: avg,
            ids: r.answered, rules: rule, result: { kind: "text",
              text: avg } }} /></dd></div>
      </dl>
      <Grid title={dist.title} head={dist.columns}
        rows={r.dist.map((x, i) => [score(i + 1), <Fig key={i}
          desk={desk} why={{ id: `rep-sat-d${String(i + 1)}`, title: name,
            subject: score(i + 1), ids: x, rules: rule,
            result: cnt(desk, x.length) }} />])} />
      <section aria-label={say("rep.sat.bars")} className={s.block}>
        <h2 className={h.h2}>{say("rep.sat.bars")}</h2>
        <ul className={s.bars}>{r.dist.map((x, i) => (
          <BarRow key={i} label={score(i + 1)} n={x.length} max={max}
            fig={x.length} />))}</ul>
      </section>
      </section>
      <section aria-label={lows.title} className={s.block}>
        <h2 className={h.h2}>{lows.title}</h2>
        {low.length === 0 ? <p className={h.empty}>{say("rep.sat.lowNone")}
        </p> : <ul className={h.list}>{low.map((t) => (
          <li key={t.id} className={h.item}>
            <span className={h.itemMain}>
              <span>{t.survey?.comment === "" ? say("rep.sat.noComment")
                : t.survey?.comment}</span>
              <span className={h.when}>{score(t.survey?.score ?? 0)}</span>
            </span><TicketLink desk={desk} id={t.id} /></li>))}</ul>}
      </section>
    </>) };
}

/** Per person: open now, resolved this week, average first response. */
export function buildWork(desk: Desk, f: Filter): Built {
  const { say } = desk;
  const rows = workload(desk.w, f, desk.settings, desk.now);
  const name = say("rep.work.name");
  const label = (p: string): string => p === "" ? say("core.unassigned")
    : desk.who(p);
  const head = [say("rep.c.person"), say("rep.c.open"),
    say("rep.c.week"), say("rep.c.avgFirst")];
  const max = Math.max(1, ...rows.map((r) => r.open.length));
  const fig = (id: string, who: string, col: string, ids: string[],
    text: string | undefined) => <Fig desk={desk}
    {...(text === undefined ? {} : { text })} why={{
      id: `rep-wl-${id}`, title: name, subject: `${who} · ${col}`, ids,
      rules: [say("rep.work.rule")], result: text === undefined
        ? cnt(desk, ids.length) : { kind: "text", text } }} />;
  const table = { title: say("rep.work.name"), columns: head,
    rows: rows.map((r) => [label(r.person), r.open.length, r.week.length,
      minText(desk, r.avgFirst)]) };
  return {
    empty: rows.every((r) => r.open.length + r.week.length +
      r.firstIds.length === 0), tables: [table],
    body: (<>
      <p className={h.muted}>{say("rep.work.rule")}</p>
      <Grid title={table.title} head={head} rows={rows.map((r, i) => {
        const who = label(r.person);
        return [who, fig(`${String(i)}o`, who, head[1]!, r.open,
          undefined), fig(`${String(i)}w`, who, head[2]!, r.week,
          undefined), fig(`${String(i)}f`, who, head[3]!, r.firstIds,
          minText(desk, r.avgFirst))];
      })} />
      <section aria-label={say("rep.work.bars")} className={s.block}>
        <h2 className={h.h2}>{say("rep.work.bars")}</h2>
        <ul className={s.bars}>{rows.map((r) => (
          <BarRow key={r.person} label={label(r.person)}
            n={r.open.length} max={max} fig={r.open.length} />))}</ul>
      </section>
    </>) };
}


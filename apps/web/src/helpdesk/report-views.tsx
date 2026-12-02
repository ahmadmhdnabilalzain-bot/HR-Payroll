import { Card, SectionHeader } from "../ui/kit";
import { deskHref } from "./bits";
import { BarRow, Fig, Grid, shareText, splitText, type Built }
  from "./report-bits";
import { backlog, slaMet, type Filter, type Pair, type SlaRow }
  from "./report-data";
import type { Desk } from "./useDesk";
import type { WordKey } from "./words";
import h from "./helpdesk.module.css";
import s from "./reports.module.css";

const BK = ["rep.bl.b0", "rep.bl.b1", "rep.bl.b2", "rep.bl.b3"] as
  const satisfies readonly WordKey[];

/** Open tickets by queue and age, and created against resolved. */
export function buildBacklog(desk: Desk, f: Filter): Built {
  const { say } = desk;
  const b = backlog(desk.w, f, desk.now);
  const name = say("rep.backlog.name");
  const fig = (key: string, label: string, ids: string[], col: string) =>
    <Fig desk={desk} why={{ id: `rep-bl-${key}-${col}`, title: name,
      subject: `${label} · ${col}`, ids, result: { kind: "count",
        n: ids.length, text: say("rep.ex.tickets", { n: ids.length }) },
      rules: [say("rep.bl.rule")] }} />;
  const head = [say("rep.c.queue"), say("rep.c.open"),
    ...BK.map((k) => say(k))];
  const lines = [...b.rows.map((r) => ({ key: r.queueId,
    label: desk.queueName(r.queueId), ids: r.ids, parts: r.buckets })),
  { key: "all", label: say("rep.total"), ids: b.ids, parts: b.buckets }];
  const max = Math.max(1, ...b.buckets.map((x) => x.length));
  const days = b.days;
  const table = { title: say("rep.bl.byQueue"), columns: head,
    rows: lines.map((l) => [l.label, l.ids.length,
      ...l.parts.map((p) => p.length)]) };
  const flow = { title: say("rep.bl.flow"),
    columns: [say("rep.c.day"), say("rep.c.created"),
      say("rep.c.resolved")],
    rows: days.map((d) => [d.day, d.created.length, d.resolved.length]) };
  return { tables: [table, flow], empty: b.ids.length === 0 &&
    days.every((d) => d.created.length + d.resolved.length === 0),
  body: (<>
    <Grid title={table.title} head={head} rows={lines.map((l) => [
      l.key === "all" ? l.label : <a className={s.link}
        href={deskHref("tickets", "queue", l.key)}>{l.label}</a>,
      fig(l.key, l.label, l.ids, say("rep.c.open")),
      ...l.parts.map((p, i) => fig(l.key, l.label, p, say(BK[i]!)))])} />
    <Card as="section" ariaLabel={say("rep.bl.ages")} pad="md">
      <SectionHeader level={2} title={say("rep.bl.ages")} />
      <ul className={s.bars}>{b.buckets.map((p, i) => (
        <BarRow key={BK[i]} label={say(BK[i]!)} n={p.length} max={max}
          fig={fig("age", say("rep.total"), p, say(BK[i]!))} />))}</ul>
    </Card>
    <Grid title={flow.title} head={flow.columns} rows={days.map((d) => [
      d.day, fig(d.day, d.day, d.created, say("rep.c.created")),
      fig(d.day, d.day, d.resolved, say("rep.c.resolved"))])} />
  </>) };
}

/** The share of tickets whose clocks were met, by queue and priority. */
export function buildSla(desk: Desk, f: Filter): Built {
  const { say } = desk;
  const r = slaMet(desk.w, f, desk.settings, desk.now);
  const name = say("rep.sla.name");
  const cell = (set: string, row: SlaRow, p: Pair, col: string,
    label: string) => {
    const t = shareText(desk, p.met.length, p.all.length);
    return <Fig desk={desk} text={t} why={{
      id: `rep-sla-${set}-${row.key || "all"}-${col}`, title: name,
      subject: `${label} · ${col}`, ids: p.all,
      result: { kind: "text", text: t }, rules: [say("rep.sla.rule")],
      working: splitText(desk, p.all, p.met) }} />;
  };
  const head = (first: string) => [first, say("rep.sla.first"),
    say("rep.sla.resolve")];
  const lines = (rows: SlaRow[], label: (k: string) => string) =>
    [...rows, { ...r.total, key: "" }].map((x) => ({ x,
      label: x.key === "" ? say("rep.total") : label(x.key) }));
  const sets = [
    { id: "q", title: say("rep.sla.byQueue"), first: say("rep.c.queue"),
      rows: lines(r.byQueue, (k) => desk.queueName(k)) },
    { id: "p", title: say("rep.sla.byPriority"), first: say("rep.c.priority"),
      rows: lines(r.byPriority, (k) => say(`core.pr.${k}` as WordKey)) }];
  const text = (x: SlaRow) => [shareText(desk, x.first.met.length,
    x.first.all.length), shareText(desk, x.resolve.met.length,
    x.resolve.all.length)];
  return {
    empty: r.total.first.all.length + r.total.resolve.all.length === 0,
    tables: sets.map((t) => ({ title: t.title, columns: head(t.first),
      rows: t.rows.map((l) => [l.label, ...text(l.x)]) })),
    body: (<>
      <p className={h.muted}>{say("rep.sla.rule")}</p>
      {sets.map((t) => <Grid key={t.title} title={t.title}
        head={head(t.first)} rows={t.rows.map((l) => [l.label,
          cell(t.id, l.x, l.x.first, say("rep.sla.first"), l.label),
          cell(t.id, l.x, l.x.resolve, say("rep.sla.resolve"), l.label)])} />)}
    </>) };
}


import { useState } from "react";
import { downloadText } from "../lib/download";
import { DownloadPdf, reportPdf, type PdfDoc } from "../pdf";
import b from "../ui/button.module.css";
import { Card } from "../ui/kit";
import { deskHref, Empty, Page, Tabs } from "./bits";
import type { Built } from "./report-bits";
import { REPORT_IDS, tablesCsv, type Filter, type KindFilter,
  type ReportId } from "./report-data";
import { buildBacklog, buildSla } from "./report-views";
import { buildFirst, buildSat, buildWork } from "./report-views2";
import type { Desk } from "./useDesk";
import type { WordKey } from "./words";
import h from "./helpdesk.module.css";
import s from "./reports.module.css";

const BUILD: Record<ReportId, (d: Desk, f: Filter) => Built> = {
  backlog: buildBacklog, sla: buildSla, "first-response": buildFirst,
  satisfaction: buildSat, workload: buildWork };

const isId = (x: string): x is ReportId =>
  (REPORT_IDS as readonly string[]).includes(x);

const nameKey = (id: ReportId): WordKey => (id === "sla" ? "rep.sla.name"
  : id === "backlog" ? "rep.backlog.name"
    : id === "first-response" ? "rep.first.name"
      : id === "satisfaction" ? "rep.sat.name" : "rep.work.name");
const askKey = (id: ReportId): WordKey => `rep.q.${id}` as WordKey;

/** The five reports, each with the question it answers. */
export function ReportsHome(p: { desk: Desk }) {
  const { say } = p.desk;
  return (
    <Page title={say("rep.title")}>
      <Tabs at="reports" />
      <p className={h.muted}>{say("rep.lede")}</p>
      <ul className={s.cards}>
        {REPORT_IDS.map((id) => (
          <li key={id}>
            <Card href={deskHref("reports", id)} pad="md">
              <span className={s.name}>{say(nameKey(id))}</span>
              <span className={s.q}>{say(askKey(id))}</span>
            </Card>
          </li>))}
      </ul>
      <p className={h.honest}>{say("rep.note")}</p>
    </Page>
  );
}

function Filters(p: { desk: Desk; f: Filter; onQueue(q: string): void;
  onKind(k: KindFilter): void }) {
  const { desk } = p;
  const { say } = desk;
  const queues = desk.w.queues.filter((q) => desk.access !== "it" ||
    q.kind === "staff");
  const kinds: KindFilter[] = desk.access === "it" ? ["all", "staff"]
    : ["all", "customer", "staff"];
  return (
    <div className={s.filters}>
      <label>{say("rep.f.queue")}
        <select value={p.f.queue}
          onChange={(e) => p.onQueue(e.target.value)}>
          <option value="">{say("rep.f.allQueues")}</option>
          {queues.map((q) => <option key={q.id} value={q.id}>
            {q.name[desk.lang]}</option>)}
        </select></label>
      <label>{say("rep.f.kind")}
        <select value={p.f.kind}
          onChange={(e) => p.onKind(e.target.value as KindFilter)}>
          {kinds.map((k) => <option key={k} value={k}>
            {say(`rep.f.kind.${k}` as WordKey)}</option>)}
        </select></label>
    </div>
  );
}

/** The file's PDF: the same tables the page draws. */
function pdfOf(desk: Desk, title: string, built: Built): PdfDoc {
  const [first, ...more] = built.tables;
  const align = (n: number) => Array.from({ length: n }, (_, i) =>
    i === 0 ? "start" as const : "end" as const);
  return reportPdf({ title,
    period: desk.say("core.clock.now", { at: desk.at(desk.now) }),
    columns: (first?.columns ?? []).map((label, i) => ({ label,
      end: i > 0 })), rows: first?.rows ?? [],
    note: desk.say("rep.note"),
    extra: { sections: more.map((t) => ({ heading: t.title,
      table: { columns: t.columns, rows: t.rows,
        align: align(t.columns.length) } })),
    ...(desk.lang === "ar" ? { lang: "ar" as const } : {}) } });
}

/** One report: filters, the figures and tables, and the two files. */
export function ReportPage(p: { desk: Desk; id: string }) {
  const { desk } = p;
  const { say } = desk;
  const [queue, setQueue] = useState("");
  const [kind, setKind] = useState<KindFilter>("all");
  if (!isId(p.id)) {
    return <Page title={say("rep.title")}><Tabs at="reports" />
      <Empty text={say("rep.unknown")} />
      <a className={s.link} href={deskHref("reports")}>{say("rep.back")}
      </a></Page>;
  }
  const f: Filter = { queue, kind, sees: desk.sees };
  const built = BUILD[p.id](desk, f);
  const name = say(nameKey(p.id));
  return (
    <Page title={name} actions={(
      <span className={h.actions}>
        <button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={() => downloadText(`helpdesk-${p.id}.csv`,
            tablesCsv(built.tables), "text/csv;charset=utf-8")}>
          {say("rep.csv")}</button>
        <DownloadPdf doc={() => pdfOf(desk, name, built)} menu={false}
          label={say("rep.pdf")} filename={`helpdesk-${p.id}.pdf`} />
      </span>)}>
      <Tabs at="reports" />
      <a className={s.link} href={deskHref("reports")}>{say("rep.back")}</a>
      <p className={h.muted}>{say(askKey(p.id))}</p>
      <Card container pad="md">
        <Filters desk={desk} f={f} onQueue={setQueue} onKind={setKind} />
      </Card>
      {built.empty ? <Empty text={say("rep.empty")} /> : built.body}
      <p className={h.honest}>{say("rep.note")}</p>
    </Page>
  );
}

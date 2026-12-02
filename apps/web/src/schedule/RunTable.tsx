import { hrefOf } from "../demo/route";
import { formatNumber } from "../i18n/format";
import { Card, StatusChip } from "../ui/kit";
import { Guide } from "../ui/templates";
import tp from "../ui/templates/templates.module.css";
import { useFmt } from "./bits";
import { areaTitle } from "./derive";
import { DELIVERY, type RunEntry } from "./model";
import s from "./schedule.module.css";

/**
 * The run log's table: each run with when, outcome, who it was for, the
 * file, its rows and size, and the one delivery wording. A line from a
 * manual run says so; one made while amounts were hidden says that too.
 */
export function RunTable(p: { runs: readonly RunEntry[] }) {
  const f = useFmt();
  const { say, lang } = f;
  if (p.runs.length === 0) {
    return (
      <Guide title={say("log.none")} why={say("log.noneWhy")}
        steps={[say("log.noneS1"), say("log.noneS2"), say("log.noneS3")]}
        way={{ label: say("detail.back"), href: hrefOf("schedule") }} />);
  }
  return (
    <Card pad="none">
      <div className={tp.tableScroll} role="region" tabIndex={0}
        aria-label={say("log.title")}>
        <table className={tp.table}>
        <thead>
          <tr>{(["at", "schedule", "report", "outcome", "recipients",
            "format", "size", "delivery"] as const).map((k) => (
            <th key={k} scope="col">{say(`col.${k}`)}</th>))}</tr>
        </thead>
        <tbody>
          {p.runs.map((r) => (
            <tr key={r.id}>
              <td>{f.when(r.at)}</td>
              <td data-label={say("col.schedule")}>
                <a className={tp.rowLink}
                  href={hrefOf("schedule", "s", r.scheduleId)}>{r.name}</a>
                {r.manual && <span className={s.note}>{` ${say("manual")}`}
                </span>}
              </td>
              <td data-label={say("col.report")}>
                {areaTitle(r.areaId, lang)}</td>
              <td data-label={say("col.outcome")}>
                <StatusChip tone={r.outcome === "failed" ? "critical"
                  : "info"}>{say(`out.${r.outcome}`)}</StatusChip>
                {r.reason !== "" && <span className={s.note}>
                  {` ${r.reason}`}</span>}
              </td>
              <td data-label={say("col.recipients")}>
                {f.people(r.recipients)}</td>
              <td data-label={say("col.format")}>
                {say(`fmt.${r.format}`)}</td>
              <td data-label={say("col.size")}>
                {r.outcome === "failed" ? "–" : say("size", {
                  rows: formatNumber(r.rows, lang), size: f.size(r.bytes) })}
                {r.masked && <span className={s.note}>
                  {` ${say("masked")}`}</span>}</td>
              <td data-label={say("col.delivery")}>
                {r.outcome === "queued" ? (lang === "en" ? DELIVERY
                  : say("delivery")) : say("delivery.none")}</td>
            </tr>
          ))}
        </tbody>
        </table>
      </div>
    </Card>
  );
}

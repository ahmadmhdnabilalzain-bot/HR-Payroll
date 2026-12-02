import { fils } from "@payroll/engine";
import type { ReactNode } from "react";
import s from "../intel/workforce/intel.module.css";
import { Card, SectionHeader, StatusChip } from "../ui/kit";
import { Money } from "../ui/Money";
import {
  RATE_ROWS,
  type RateRow,
  openRows,
  percentOf,
  rowParam,
} from "./rate-table";
import { useWords, type Say, type WordKey } from "./words";

/**
 * The dated GPSSA rate table on the pension settings. Shown only when
 * Compute pension is on, so the default story does not change. Every
 * value is read from the rule pack; a row we could not re-read today
 * says "Needs confirmation" with the date of its last read.
 */
export function RateTable() {
  const say = useWords();
  const open = openRows();
  return (
    <section data-rate-table="" aria-labelledby="rate-title">
      <Card container pad="md">
      <SectionHeader level={3} id="rate-title" title={say("rate.title")} />
      <p>{say("rate.lede")}</p>
      <p data-rate-open="">{say("rate.open", { n: open })}</p>
      <div className={s.tableWrap}>
        <table className={s.table}>
          <thead>
            <tr>
              <th>{say("rate.col.value")}</th>
              <th>{say("rate.col.source")}</th>
              <th>{say("rate.col.status")}</th>
            </tr>
          </thead>
          <tbody>
            {RATE_ROWS.map((r) => <RateLine key={r.id} row={r}
              say={say} />)}
          </tbody>
        </table>
      </div>
      </Card>
    </section>
  );
}

/** The value cell: a rate, an AED limit (Money) or a fixed phrase. */
function valueOf(row: RateRow, say: Say): ReactNode {
  if (row.kind === "text") return say(`rate.val.${row.id}` as WordKey);
  const v = rowParam(row)?.value;
  if (v === null || v === undefined) return say("rate.status.open");
  if (row.kind === "bps") return percentOf(String(v));
  return <Money value={fils(BigInt(String(v)))} size="sm" tween={false} />;
}

function RateLine({ row, say }: { row: RateRow; say: Say }) {
  const open = row.status === "needs-confirmation";
  return (
    <tr data-rate-row={row.id} data-status={row.status}>
      <td>
        <strong>{say(`rate.row.${row.id}` as WordKey)}</strong>
        <br />
        <span className={s.muted}>
          {row.usedInCalc ? null : say("rate.notUsed")}
        </span>
      </td>
      <td>
        {row.article}
        <br />
        <span className={s.muted}>
          {say("rate.effective", { on: row.effective })}; {" "}
          {say("rate.lastRead", { on: row.lastRead })}
        </span>
        <br />
        <a href={row.url} target="_blank" rel="noreferrer">{row.url}</a>
      </td>
      <td className={s.num}>
        {valueOf(row, say)}
        <br />
        <StatusChip tone={open ? "attention" : "positive"} quiet>
          {say(open ? "rate.status.open" : "rate.status.confirmed")}
        </StatusChip>
      </td>
    </tr>
  );
}


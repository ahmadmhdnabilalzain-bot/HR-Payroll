import { formatDayMonth } from "../i18n/format";
import { useMaskText } from "../ui/mask";
import type { HistoryLine, ItemCtx, ItemView } from "./model";
import s from "./item.module.css";

/**
 * The History beside the item: how it happened and since when (from
 * the audit trail, with the actor's name and the demo clock's time),
 * the steps taken on it, earlier occurrences for the same person, and
 * whether the same kind of thing was solved before, and how.
 */
export function ItemHistory(p: { v: ItemView; ctx: ItemCtx }) {
  const { v, ctx } = p;
  const mask = useMaskText();
  const line = (h: HistoryLine) => (
    <li key={h.key}>
      <span className={s.when}>{when(h.at)}{h.actorId === null
        ? " · Checks" : ` · ${ctx.d.employee(h.actorId).name.en}`}</span>
      <span>{mask(h.text)}</span>
      {h.detail !== undefined && h.detail !== "" &&
        <span className={s.detail}>{mask(h.detail)}</span>}
      {h.due !== undefined && h.due !== null &&
        <span className={s.when}>{`Due ${formatDayMonth(h.due, "en")}`}
        </span>}
    </li>
  );
  return (
    <div className={s.history}>
      <h2 className={s.h}>History</h2>
      {v.history.length === 0
        ? <p className={s.muted}>Nothing recorded yet.</p>
        : <ol className={s.timeline}>{v.history.map(line)}</ol>}
      <h3 className={s.h3}>Previous occurrences</h3>
      {v.previous.length === 0
        ? <p className={s.muted}>No earlier entry for this person.</p>
        : <ol className={s.timeline}>{v.previous.map(line)}</ol>}
      <h3 className={s.h3}>Solved before?</h3>
      <p className={s.muted}>{v.solvedBefore === null
        ? "No earlier fix of this kind on record."
        : `Yes: ${mask(v.solvedBefore)}`}</p>
    </div>
  );
}

/** "27 Oct, 09:28" (demo clock), or "5 Oct" for a date alone. */
function when(at: string): string {
  const d = formatDayMonth(at.slice(0, 10), "en");
  const time = at.slice(11, 16);
  return time === "" || time === "23:59" ? d : `${d}, ${time}`;
}

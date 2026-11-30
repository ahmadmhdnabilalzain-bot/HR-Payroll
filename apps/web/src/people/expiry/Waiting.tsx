import { useDemo } from "../../demo/state";
import { useLocale } from "../../i18n/LocaleProvider";
import {
  FilterList,
  PageFoot,
  PageHead,
  StatusPill,
  type StatusTone,
} from "../../ui/templates";
import { dayText } from "../words";
import s from "./expiry.module.css";
import {
  hrHandling,
  itemHref,
  waitingCounts,
  waitingOnHr,
} from "./model";

const TONE: Record<string, StatusTone> = { overdue: "stop",
  "due-today": "warn", "on-time": "neutral" };

/**
 * SEAM (bb3): the grade chip beside a name lands with the shared grade
 * component; until then the name stands alone.
 */
const GradeChip = (_p: { employeeId: string }) => null;

/**
 * Waiting on HR (`#/people/papers/waiting`): staff requests, profile
 * changes, help desk cases and letter requests in one list, overdue
 * first. Things that need action, not decisions.
 */
export function Waiting() {
  const { data, state } = useDemo();
  const { lang } = useLocale();
  if (state.role === "gm") {
    return (
      <div className={s.frame}>
        <PageHead title="Waiting on HR"
          lede="Requests from staff that HR is answering." />
        <p className={s.line}>HR is handling:{" "}
          <strong>{hrHandling(data, state)}</strong></p>
        <PageFoot />
      </div>
    );
  }
  const rows = waitingOnHr(data, state);
  const n = waitingCounts(data, state);
  const name = (id: string) => data.employee(id).name[lang];
  return (
    <FilterList title="Waiting on HR"
      lede="Everything staff are waiting for HR on, in one list: staff
        requests, profile changes, help desk cases and letter requests.
        Overdue first."
      rows={rows} rowKey={(r) => r.id}
      searchText={(r) => `${name(r.employeeId)} ${r.title}`}
      searchPlaceholder="Search a name or a request"
      meta={<ul className={s.counts} aria-label="Counts">
        <li>Waiting <strong>{n.total}</strong></li>
        <li>Overdue <strong>{n.overdue}</strong></li>
        <li>Due today <strong>{n.dueToday}</strong></li>
      </ul>}
      segments={[
        { id: "all", label: "All", match: () => true },
        { id: "late", label: "Overdue", match: (r) => r.sla === "overdue" },
        { id: "req", label: "Staff requests", match: (r) =>
          r.type === "staff-request" },
        { id: "chg", label: "Profile changes", match: (r) =>
          r.type === "profile-change" },
        { id: "help", label: "Help desk", match: (r) =>
          r.type === "help-desk" },
        { id: "let", label: "Letters", match: (r) =>
          r.type === "letter-request" },
      ]}
      rowHref={(r) => itemHref("request", r.id, data, state)}
      avatar={(r) => ({ id: r.employeeId, name: name(r.employeeId) })}
      columns={[
        { key: "who", label: "Person", render: (r) => (
          <span>{name(r.employeeId)}<GradeChip employeeId={r.employeeId} />
            <span className={s.meta}>{" "}· {r.title}</span></span>) },
        { key: "type", label: "Type", render: (r) => r.display.type },
        { key: "age", label: "Waiting", render: (r) => (
          <span>{r.display.age}<span className={s.meta}>{" "}· since{" "}
            {dayText(r.raisedOn, lang)}</span></span>) },
        { key: "sla", label: "Answer by", render: (r) => (
          <StatusPill tone={TONE[r.sla] ?? "neutral"}>{r.display.sla}
          </StatusPill>) },
      ]}
      empty="Nobody is waiting on HR." />
  );
}

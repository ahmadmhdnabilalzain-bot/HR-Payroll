import { useState } from "react";
import { personFor } from "../demo/time-off";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { Button } from "../ui/Button";
import { Card, SectionHeader, StatusChip } from "../ui/kit";
import { PageHead } from "../ui/templates";
import t from "../ui/templates/templates.module.css";
import c from "./filedrop.module.css";
import type { FailAt } from "./model";
import {
  MAY_EDIT,
  REPORT,
  REPORTS,
  type Cadence,
  type ReportKind,
  type Schedule,
} from "./state";
import { say } from "./words";

/** The schedules page: one row per fixed report, off by default. */
export function Schedules() {
  const { state } = useDemo();
  const { lang } = useLocale();
  return (
    <div className={t.page}>
      <PageHead title={say(lang, "sched.title")}
        lede={say(lang, "sched.lede")} />
      {state.filedrop.destinations.length === 0 && (
        <p className={c.note}>{say(lang, "sched.noDest")}</p>
      )}
      {REPORTS.map((r) => <ReportRow key={r} report={r} />)}
    </div>
  );
}

const DAYS = Array.from({ length: 28 }, (_, i) => i + 1);
const OUTCOMES: readonly FailAt[] = ["none", "connect", "write"];
const OUTCOME_WORD = {
  none: "outcome.delivered",
  connect: "outcome.connect",
  write: "outcome.write",
} as const;

/**
 * One report: its destination, schedule and on or off, then Send now.
 * Send now uses the destination saved for the report, and the demo
 * outcome picked beside it (delivered, or a failure for the demo).
 */
function ReportRow(p: { report: ReportKind }) {
  const { data, state, dispatch } = useDemo();
  const { lang } = useLocale();
  const saved: Schedule = state.filedrop.schedules[p.report];
  const [draft, setDraft] = useState<Schedule>(saved);
  const [failAt, setFailAt] = useState<FailAt>("none");
  const may = !state.readOnly && MAY_EDIT(state.role);
  const id = `fd-${p.report}`;
  const by = personFor(data, state.role);
  const save = () => dispatch({ type: "filedrop", op: "schedule",
    report: p.report, destinationId: draft.destinationId,
    cadence: draft.cadence, day: draft.day, on: draft.on, by,
    role: state.role, at: data.people.asOf });
  const send = () => dispatch({ type: "filedrop", op: "send",
    report: p.report, failAt, by, role: state.role,
    at: data.people.asOf });
  return (
    <Card as="section" labelledBy={id} container>
      <SectionHeader level={2} id={id}
        title={say(lang, REPORT[p.report].title)} />
      <div className={c.statusLine}>
        <StatusChip tone={saved.on ? "positive" : "neutral"} quiet>
          {saved.on ? say(lang, "state.on") : say(lang, "state.off")}
        </StatusChip>
      </div>
      <label className={t.field}>
        <span>{say(lang, "sched.destination")}</span>
        <select disabled={!may} value={draft.destinationId ?? ""}
          onChange={(e) => setDraft({ ...draft,
            destinationId: e.target.value === "" ? null : e.target.value,
            on: e.target.value === "" ? false : draft.on })}>
          <option value="">—</option>
          {state.filedrop.destinations.map((d) => (
            <option key={d.id} value={d.id}>{d.name}</option>
          ))}
        </select>
      </label>
      <label className={t.field}>
        <span>{say(lang, "sched.cadence")}</span>
        <select disabled={!may} value={draft.cadence}
          onChange={(e) => setDraft({ ...draft,
            cadence: e.target.value as Cadence })}>
          <option value="daily">{say(lang, "cadence.daily")}</option>
          <option value="monthly">{say(lang, "cadence.monthly")}</option>
        </select>
      </label>
      {draft.cadence === "monthly" && (
        <label className={t.field}>
          <span>{say(lang, "sched.day")}</span>
          <select disabled={!may} value={draft.day}
            onChange={(e) => setDraft({ ...draft,
              day: Number(e.target.value) })}>
            {DAYS.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
        </label>
      )}
      <label className={c.check}>
        <input type="checkbox" disabled={!may || draft.destinationId === null}
          checked={draft.on}
          onChange={(e) => setDraft({ ...draft, on: e.target.checked })} />
        <span>{say(lang, "sched.on")}</span>
      </label>
      <div className={`${t.formActions} ${c.actions}`}>
        <Button variant="secondary" disabled={!may} onClick={save}>
          {say(lang, "sched.save")}</Button>
        <label className={t.field}>
          <span>{say(lang, "sched.outcome")}</span>
          <select value={failAt} disabled={!may}
            onChange={(e) => setFailAt(e.target.value as FailAt)}>
            {OUTCOMES.map((o) => (
              <option key={o} value={o}>{say(lang, OUTCOME_WORD[o])}</option>
            ))}
          </select>
        </label>
        <Button variant="primary" disabled={!may ||
          saved.destinationId === null} onClick={send}>
          {say(lang, "sched.sendNow")}</Button>
      </div>
    </Card>
  );
}

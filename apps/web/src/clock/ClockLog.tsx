import { useState } from "react";
import type { CaptureMode } from "@payroll/time-client/clock";
import { hhmmOf, type ClockEvent, type PhotoAccess }
  from "../demo/clock-state";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { useWho } from "../time/shared";
import b from "../ui/button.module.css";
import { PageHead, Sheet } from "../ui/templates";
import { VAULT } from "./ports";
import { mayOpenPhoto, todayOf } from "./model";
import s from "./clock.module.css";

const MODES: [CaptureMode, string][] = [["off", "Off"],
  ["photo", "Photo when attendance is logged"],
  ["photo+location", "Photo and location when attendance is logged"]];
const ACCESS: [PhotoAccess, string][] = [["hr", "HR only"],
  ["hr-gm", "HR and the General manager"],
  ["hr-manager", "HR and the line manager"]];
const KIND = { in: "In", out: "Out", "break-start": "Break starts",
  "break-end": "Break ends" } as const;

/** Settings for the capture: off, photo, or photo and location. */
function Settings() {
  const { data, state, dispatch } = useDemo();
  const cur = state.clockSetting;
  const [mode, setMode] = useState<CaptureMode>(cur.mode);
  const [days, setDays] = useState(cur.retentionDays === null ? ""
    : String(cur.retentionDays));
  const [access, setAccess] = useState<PhotoAccess>(cur.access);
  const [err, setErr] = useState<string | null>(null);
  const save = (): void => {
    if (mode !== "off" && days === "") {
      setErr("Choose how long photos are kept before turning this on.");
      return;
    }
    setErr(null);
    dispatch({ type: "clock-setting", setting: { mode, access,
      retentionDays: days === "" ? null : Number(days) } });
  };
  return (
    <section className={s.card} aria-labelledby="clk-set">
      <h2 id="clk-set" className={s.title}>Attendance capture (tenant setting)
      </h2>
      <p className={s.muted}>New companies start with this off. Each
        person agrees first, and can log attendance without it.</p>
      <label className={s.field}>Capture
        <select value={mode} onChange={(e) =>
          setMode(e.target.value as CaptureMode)}>
          {MODES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select></label>
      <label className={s.field}>Keep photos for
        <select value={days} onChange={(e) => setDays(e.target.value)}>
          <option value="">Choose a retention period</option>
          {data.clock.retentionChoices.map((d) => (
            <option key={d} value={d}>{d} days</option>))}
        </select></label>
      <label className={s.field}>Who may open a photo
        <select value={access} onChange={(e) =>
          setAccess(e.target.value as PhotoAccess)}>
          {ACCESS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select></label>
      {err !== null && <p className={s.note} role="alert">{err}</p>}
      <div className={s.row}>
        <button type="button" className={`${b.btn} ${b.primary}`}
          onClick={save}>Save setting</button>
      </div>
    </section>
  );
}

/**
 * Clock events today. HR sees the exceptions (away from a site, no photo
 * or place) and, by default, the photos; a manager sees the team's
 * events with the site's name and nothing else; every opening of a
 * photo is written to the audit trail.
 */
export function ClockLog() {
  const { data, state, dispatch } = useDemo();
  const who = useWho();
  const [shown, setShown] = useState<{ url: string; label: string } | null>(
    null);
  const hr = state.role === "hr";
  const may = mayOpenPhoto(state.role, state.clockSetting.access);
  const me = personFor(data, state.role);
  const date = todayOf(data);
  const rows = state.clockEvents.filter((e) => !e.undone && !e.queued &&
    e.date === date && who.visible.has(e.employeeId));
  const open = async (e: ClockEvent): Promise<void> => {
    if (e.photoRef === null) return;
    const got = await VAULT.get(e.photoRef);
    if (got === null) return;
    dispatch({ type: "clock-photo-view", eventId: e.id, by: me, on: date });
    setShown({ url: got.dataUrl, label: got.meta.label });
  };
  const flag = (e: ClockEvent): string => [e.away ? "Away from site" : "",
    e.gaps.length > 0 ? "No photo or place" : "",
    e.queued ? "Waiting to send" : ""].filter((x) => x !== "").join(", ");
  return (
    <div className={s.page}>
      <PageHead title="Attendance log"
        lede="Today's clock events. Photos are records a person reviews; they
          prove nothing about who someone is." />
      {hr && <Settings />}
      <section className={s.stack} aria-labelledby="clk-rows">
        <h2 id="clk-rows" className={s.title}>Today</h2>
        {rows.length === 0 ? <p className={s.muted}>
          No clock events yet today.</p> : (
          <ul className={s.events}>
            {rows.map((e) => (
              <li key={e.id}>
                <span>{who.name(e.employeeId)}: {KIND[e.kind]}{" "}
                  {hhmmOf(e.minute)}{e.placeName !== null
                    ? `, at ${e.placeName}` : ""}
                {hr && flag(e) !== "" ? ` (${flag(e)})` : ""}</span>
                {may && e.photoRef !== null && (
                  <button type="button" className={`${b.btn} ${b.quiet}`}
                    onClick={() => void open(e)}>Open photo</button>)}
              </li>))}
          </ul>)}
        {!may && <p className={s.muted}>Photos are opened by HR only.</p>}
      </section>
      <Sheet open={shown !== null} title="Attendance photo"
        onClose={() => setShown(null)}>
        {shown !== null && (
          <div className={s.stack}>
            <img className={s.shot} src={shown.url} alt={shown.label} />
            <p className={s.muted}>{shown.label}. This opening was logged.
            </p>
          </div>)}
      </Sheet>
    </div>
  );
}

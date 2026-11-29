import { useState } from "react";
import { hrefOf } from "../../demo/route";
import { checkClash, type ClashKind } from "./clash";
import { clashRulesOf } from "./source";
import { Basis, ClashNotes, Page, Strip, useOps } from "./ui";
import s from "./ops.module.css";

const KINDS: readonly { id: ClashKind; label: string }[] = [
  { id: "meeting", label: "Meeting" }, { id: "shift", label: "Shift" },
  { id: "deadline", label: "Deadline" }, { id: "drill", label: "Drill" }];

/**
 * `#/intel/clash`: try a date, a time and the people, and see what the
 * company's own calendar says. The same function sits behind the
 * 1-on-1 date, the task deadline and the roll-call drill.
 */
export function ClashPage() {
  const c = useOps();
  const rules = clashRulesOf(c);
  const [kind, setKind] = useState<ClashKind>("meeting");
  const [date, setDate] = useState("");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [who, setWho] = useState<string[]>([]);
  const people = c.viewer.role === "manager"
    ? c.staff.filter((p) => c.viewer.reports.has(p.id)) : c.staff;
  const warnings = date === "" ? [] : checkClash({ date,
    start: start || undefined, end: end || undefined, kind, who }, rules);
  const r = rules.ramadan;
  return (
    <Page id="intel-clash" title="Calendar check"
      lede="Before you set a meeting, a shift or a deadline, see whether it
        meets a public holiday, Ramadan hours, the Friday prayer window or
        booked leave.">
      <Strip items={[["Holiday dates entered", rules.holidays.length],
        ["Ramadan dates", r === null ? "none" : `${r.from} to ${r.to}`],
        ["Friday prayer window", rules.prayer.on && rules.prayer.start !== ""
          ? `${rules.prayer.start} to ${rules.prayer.end}` : "not set"]]} />
      <section className={s.section} aria-labelledby="clash-try">
        <h2 className={s.h2} id="clash-try">Try a date</h2>
        <div className={s.row}>
          <label className={s.field}><span>What is it</span>
            <select className={s.input} value={kind}
              onChange={(e) => setKind(e.target.value as ClashKind)}>
              {KINDS.map((k) => (
                <option key={k.id} value={k.id}>{k.label}</option>))}
            </select></label>
          <label className={s.field}><span>Date</span>
            <input type="date" className={s.input} value={date}
              onChange={(e) => setDate(e.target.value)} /></label>
          <label className={s.field}><span>Starts</span>
            <input type="time" className={s.input} value={start}
              onChange={(e) => setStart(e.target.value)} /></label>
          <label className={s.field}><span>Ends</span>
            <input type="time" className={s.input} value={end}
              onChange={(e) => setEnd(e.target.value)} /></label>
        </div>
        <fieldset className={s.group}>
          <legend className={s.groupTitle}>People involved</legend>
          <ul className={s.names}>
            {people.slice(0, 12).map((p) => (
              <li key={p.id}>
                <label className={s.check}>
                  <input type="checkbox" checked={who.includes(p.id)}
                    onChange={(e) => setWho(e.target.checked
                      ? [...who, p.id] : who.filter((x) => x !== p.id))} />
                  {p.name.en}
                </label>
              </li>))}
          </ul>
        </fieldset>
        {date === "" ? <p className={s.muted}>Pick a date to check it.</p>
          : warnings.length === 0 ? (
            <p role="status">Nothing in the company's calendar clashes with
              this date. That is only what has been entered: the check does
              not guess.</p>)
            : <ClashNotes warnings={warnings} name={c.name} />}
      </section>
      <Basis>Read from: the holiday dates, Ramadan dates and prayer window
        your company entered in{" "}
        {c.viewer.role === "hr" ? <a href={hrefOf("intel", "ops-settings")}>
          Setup</a> : "Setup"}, and booked leave in Time off. No foreign
        calendar and no profile of anyone is used.</Basis>
    </Page>
  );
}

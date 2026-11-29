import { useState } from "react";
import { UnexplainedPanel } from "../absence/Unexplained";
import { FlagPanel } from "../hrflags/Panel";
import { useClockOverlay } from "../clock/overlay";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { itemHref } from "../item/href";
import { dayText } from "../people/words";
import { LinkItem } from "../ui/RowLink";
import { PageHead } from "../ui/templates";
import tpl from "../ui/templates/templates.module.css";
import { useTimeData, useWho } from "../time/shared";
import {
  exceptionsToday,
  presenceRows,
  type ExceptionKind,
  type Presence,
} from "./model";
import { hrefIfOpen, PresenceStatus, PRESENCE, Strip } from "./parts";
import s from "./ops.module.css";
import { seatOf } from "../nav/seats";

const ORDER: Presence[] = ["present", "late", "absent", "leave", "remote",
  "not-yet"];
const EXC: Record<ExceptionKind, string> = { late: "Late",
  absent: "Absent", missing: "Missing punch", overtime: "Overtime",
  away: "Away from site", gap: "No photo or place" };

/** Teams in the people list's order, with their people. */
export function byTeam<T extends { id: string }>(rows: T[],
  deptOf: (id: string) => string): [string, T[]][] {
  const m = new Map<string, T[]>();
  for (const r of rows) m.set(deptOf(r.id), [...m.get(deptOf(r.id)) ?? [],
    r]);
  return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0]));
}

/**
 * Attendance today (bb4): who is in, late, absent, on leave or remote,
 * by team, and the exceptions, each linked to the Time page where it
 * is decided. From the clocks; no pay is shown.
 */
export function AttendanceToday() {
  const t = useTimeData();
  const who = useWho();
  const { data, state } = useDemo();
  const [only, setOnly] = useState<Presence | null>(null);
  const [dept, setDept] = useState("all");
  const deptOf = (id: string) => data.people.person(id)?.department[who
    .lang] ?? "";
  const clock = useClockOverlay();
  const all = presenceRows(t, who.visible, clock.live);
  const rows = all.filter((r) => dept === "all" ||
    data.people.person(r.id)?.departmentId === dept);
  const shown = rows.filter((r) => only === null || r.presence === only);
  const exc = exceptionsToday(t, rows, state,
    clock.alerts(rows.map((r) => r.id)));
  const depts = data.people.departments().filter((d) => all.some((r) =>
    data.people.person(r.id)?.departmentId === d.id));
  const n = (p: Presence) => rows.filter((r) => r.presence === p).length;
  return (
    <div className={tpl.page}>
      <PageHead title="Attendance today"
        lede={`${dayText(t.asOf, who.lang)}. ${n("present") + n("late")} ` +
          `of ${rows.length} in, from the readers and phones. Working ` +
          "from home is on Fridays under the sample rule."} />
      <Strip label="Today's counts" items={ORDER.map((p) => ({
        label: PRESENCE[p][0] === "In" ? "Present" : PRESENCE[p][0],
        value: n(p), tone: p === "absent" && n(p) > 0 ? "stop" as const
          : p === "late" && n(p) > 0 ? "warn" as const : undefined,
        pressed: only === p,
        onClick: () => setOnly(only === p ? null : p) }))} />
      <FlagPanel kinds={["unjustified", "below-standard"]} />
      <UnexplainedPanel />
      <div className={s.filters}>
        <label>Team
          <select value={dept} onChange={(e) => setDept(e.target.value)}>
            <option value="all">All teams</option>
            {depts.map((d) => <option key={d.id} value={d.id}>
              {d.name[who.lang]}</option>)}
          </select>
        </label>
        {only !== null && (
          <button type="button" className={`${s.btn} ${s.link}`}
            onClick={() => setOnly(null)}>Show everyone</button>
        )}
      </div>
      <section className={s.section} aria-labelledby="exc-title">
        <h2 id="exc-title" className={s.h2}>Exceptions</h2>
        {exc.length === 0 ? <p className={s.muted}>Nothing to look at.</p>
          : (
            <ul className={s.list}>
              {exc.map((x) => {
                const href = x.item !== undefined
                  ? itemHref("clock-alert", x.item)
                  : hrefIfOpen(seatOf(state), "time-off", ...x.page);
                const to = href ?? (x.employeeId === null ? undefined
                  : hrefOf("people", x.employeeId));
                const name = x.employeeId === null ? "A badge no one owns"
                  : who.name(x.employeeId);
                return (
                  <LinkItem key={x.id} className={s.item} href={to}
                    {...(to === undefined ? { "data-static": "" } : {})}>
                    <span className={s.itemMain}>
                      <strong>{EXC[x.kind]}: {name}</strong>
                      <span className={s.muted}>{x.detail}</span>
                    </span>
                    {href !== null && (
                      <span className={s.itemEnd}>
                        <a className={s.link} href={href}>
                          {x.kind === "overtime" ? "Decide" : x.kind ===
                            "missing" ? "Match the punch" : "Open the record"}
                        </a>
                      </span>
                    )}
                  </LinkItem>
                );
              })}
            </ul>
          )}
      </section>
      <section className={s.section} aria-labelledby="teams-title">
        <h2 id="teams-title" className={s.h2}>By team</h2>
        {shown.length === 0 ? (
          <p className={s.muted}>No one to show. Pick another count.</p>
        ) : (
          <div className={s.teams}>
            {byTeam(shown, deptOf).map(([team, people]) => (
              <div key={team} className={s.team}>
                <div className={s.teamHead}>
                  <span>{team}</span>
                  <span className={s.muted}>{people.length}</span>
                </div>
                <ul className={s.people}>
                  {people.map((r) => (
                    <LinkItem key={r.id} className={s.person}
                      href={hrefOf("people", r.id)}>
                      <a href={hrefOf("people", r.id)}>{who.name(r.id)}</a>
                      <span className={s.itemEnd}>
                        {r.clockIn !== null && (
                          <span className={s.muted}>{r.clockIn}</span>)}
                        <PresenceStatus presence={r.presence} />
                      </span>
                    </LinkItem>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

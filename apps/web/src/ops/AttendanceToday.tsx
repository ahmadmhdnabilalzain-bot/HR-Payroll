import { useState } from "react";
import { UnexplainedPanel } from "../absence/Unexplained";
import { FlagPanel } from "../hrflags/Panel";
import { useClockOverlay } from "../clock/overlay";
import { hrefOf } from "../demo/route";
import type { MessageKey } from "../i18n/t";
import { useLocale } from "../i18n/LocaleProvider";
import { useDemo } from "../demo/state";
import { itemHref } from "../item/href";
import { dayText } from "../people/words";
import { LinkItem } from "../ui/RowLink";
import { PageHead } from "../ui/templates";
import tpl from "../ui/templates/templates.module.css";
import { useTimeData, useWho } from "../time/shared";
import { Avatar, Card, SectionHeader } from "../ui/kit";
import {
  CircleAlert, CircleDashed, Clock, Laptop, Plane, UserRound,
} from "../ui/kit/icons";
import {
  exceptionsToday,
  presenceRows,
  rosterIds,
  type ExceptionKind,
  type Presence,
} from "./model";
import { hrefIfOpen, PRESENCE } from "./parts";
import { PresenceChip, Tiles } from "./TaskParts";
import s from "./ops.module.css";
import k from "./TaskParts.module.css";
import a from "./AttendanceToday.module.css";
import { seatOf } from "../nav/seats";

const ORDER: Presence[] = ["present", "late", "absent", "leave", "remote",
  "not-yet"];
const ICON = { present: UserRound, late: Clock, absent: CircleAlert,
  leave: Plane, remote: Laptop, "not-yet": CircleDashed };
const EXC: Record<ExceptionKind, MessageKey> = {
  late: "swOkrOps.opsExcLate", absent: "swOkrOps.opsExcAbsent",
  missing: "swOkrOps.opsExcMissing", overtime: "swOkrOps.opsExcOvertime",
  away: "swOkrOps.opsExcAway", gap: "swOkrOps.opsExcGap" };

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
  const { t: tr } = useLocale();
  const t = useTimeData();
  const who = useWho();
  const { data, state } = useDemo();
  const [only, setOnly] = useState<Presence | null>(null);
  const [dept, setDept] = useState("all");
  const deptOf = (id: string) => data.people.person(id)?.department[who
    .lang] ?? "";
  const clock = useClockOverlay();
  const all = presenceRows(data, state, rosterIds(data, state, who.visible));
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
      <PageHead title={tr("swOkrOps.opsAttTitle")}
        lede={tr("swOkrOps.opsAttLede", { day: dayText(t.asOf, who.lang),
          n: n("present") + n("late"), total: rows.length })} />
      <Tiles label={tr("swOkrOps.opsAttCounts")} items={ORDER.map((p) => ({
        label: p === "present" ? tr("swOkrOps.opsPresCountPresent")
          : tr(PRESENCE[p][0]),
        value: n(p), icon: ICON[p],
        tone: p === "absent" && n(p) > 0 ? "stop" as const
          : p === "late" && n(p) > 0 ? "warn" as const : undefined,
        pressed: only === p,
        onClick: () => setOnly(only === p ? null : p) }))} />
      <div className={k.grid}>
        <Card as="section" pad="md" className={k.half} container>
          <FlagPanel kinds={["unjustified", "below-standard"]} />
        </Card>
        <Card as="section" pad="md" className={k.half} container>
          <UnexplainedPanel />
        </Card>
        <Card pad="sm" className={k.cols} container>
          <div className={s.filters}>
            <label>{tr("swOkrOps.opsAttTeam")}
              <select value={dept} onChange={(e) =>
                setDept(e.target.value)}>
                <option value="all">{tr("swOkrOps.opsAttAllTeams")}</option>
                {depts.map((d) => <option key={d.id} value={d.id}>
                  {d.name[who.lang]}</option>)}
              </select>
            </label>
            {only !== null && (
              <button type="button" className={`${s.btn} ${s.link}`}
                onClick={() => setOnly(null)}>
                {tr("swOkrOps.opsAttShowAll")}</button>
            )}
          </div>
        </Card>
        <Card as="section" pad="md" className={k.cols} container
          labelledBy="exc-title">
          <SectionHeader level={2} id="exc-title"
            title={tr("swOkrOps.opsAttExceptions")} />
          {exc.length === 0 ? <p className={k.muted}>
            {tr("swOkrOps.opsAttNothing")}</p>
            : (
              <ul className={k.rows}>
                {exc.map((x) => {
                  const href = x.item !== undefined
                    ? itemHref("clock-alert", x.item)
                    : hrefIfOpen(seatOf(state), "time-off", ...x.page);
                  const to = href ?? (x.employeeId === null ? undefined
                    : hrefOf("people", x.employeeId));
                  const name = x.employeeId === null
                    ? tr("swOkrOps.opsAttNoOwner") : who.name(x.employeeId);
                  return (
                    <LinkItem key={x.id}
                      className={`${k.row} ${s.item}`} href={to}
                      {...(to === undefined ? { "data-static": "" } : {})}>
                      <span className={k.rowMain}>
                        {x.employeeId !== null && (
                          <Avatar id={x.employeeId} name={name} size={32} />)}
                        <span className={k.rowText}>
                          <strong>{tr("swOkrOps.opsAttExcLine",
                            { kind: tr(EXC[x.kind]), name })}</strong>
                          <span className={k.muted}>{x.detail}</span>
                        </span>
                      </span>
                      {href !== null && (
                        <span className={k.rowEnd}>
                          <a className={s.link} href={href}>
                            {x.kind === "overtime"
                              ? tr("swOkrOps.opsAttDecide")
                              : x.kind === "missing"
                                ? tr("swOkrOps.opsAttMatch")
                                : tr("swOkrOps.opsAttOpenRecord")}
                          </a>
                        </span>
                      )}
                    </LinkItem>
                  );
                })}
              </ul>
            )}
        </Card>
      </div>
      <section aria-labelledby="teams-title" className={a.stack}>
        <SectionHeader level={2} id="teams-title"
          title={tr("swOkrOps.opsAttByTeam")} />
        {shown.length === 0 ? (
          <p className={k.muted}>{tr("swOkrOps.opsAttNoOne")}</p>
        ) : (
          <div className={a.teams}>
            {byTeam(shown, deptOf).map(([team, people]) => (
              <Card key={team} pad="md" container>
                <SectionHeader level={3} title={team}
                  count={people.length} />
                <ul className={k.rows}>
                  {people.map((r) => (
                    <LinkItem key={r.id} className={`${k.row} ${s.person}`}
                      href={hrefOf("people", r.id)}>
                      <span className={k.rowMain}>
                        <Avatar id={r.id} name={who.name(r.id)} size={32} />
                        <span className={k.rowName}>
                          <a href={hrefOf("people", r.id)}>
                            {who.name(r.id)}</a>
                        </span>
                      </span>
                      <span className={k.rowEnd}>
                        {r.clockIn !== null && (
                          <span className={k.muted}>{r.clockIn}</span>)}
                        <PresenceChip presence={r.presence} />
                      </span>
                    </LinkItem>
                  ))}
                </ul>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

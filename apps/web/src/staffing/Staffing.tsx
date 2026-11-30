import { useState } from "react";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { formatDate, formatMonth } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { Drawer } from "../ui/Drawer";
import { useRowLink } from "../ui/RowLink";
import { Empty, PageHead } from "../ui/templates";
import type { ViewProps } from "../views";
import { mayReadStaffing, scopeOf, shiftMonth, staffingFlagsFor }
  from "./calc";
import { StaffingSetup } from "./Setup";
import { staffingSettingOf } from "./state";
import { say } from "./words";
import s from "./staffing.module.css";
import type { StaffingFlag } from "@payroll/engine";

/** `#/staffing`: the screen; `#/staffing/setup`: the minimums. */
export function StaffingView(p: ViewProps) {
  return p.rest[0] === "setup" ? <StaffingSetup /> : <StaffingScreen />;
}

const key = (f: StaffingFlag): string =>
  `${f.date}|${f.departmentId}|${f.roleId ?? ""}|${f.shiftId ?? ""}`;

function Day(p: { flag: StaffingFlag; onOpen(): void }) {
  const { lang } = useLocale();
  const { data } = useDemo();
  const f = p.flag;
  const dept = data.people.departments().find((x) => x.id ===
    f.departmentId)?.name[lang] ?? f.departmentId;
  const row = useRowLink({ onActivate: p.onOpen });
  const vars = { dept, role: f.roleId ?? "", available: f.available,
    minimum: f.minimum, short: f.shortBy };
  return (
    <li {...row} className={s.day} data-testid="staffing-day">
      <span className={s.date}>{formatDate(f.date, lang)}</span>
      <span className={s.short}>
        {say(lang, f.roleId === null ? "line" : "lineRole", vars)}</span>
    </li>
  );
}

function Why(p: { flag: StaffingFlag | null; onClose(): void }) {
  const { lang } = useLocale();
  const { data, state } = useDemo();
  const f = p.flag;
  const name = (id: string): string =>
    data.people.person(id)?.name[lang] ?? id;
  const v = state.staffingVersions.at(-1);
  const dept = f === null ? "" : data.people.departments().find((x) =>
    x.id === f.departmentId)?.name[lang] ?? f.departmentId;
  return (
    <Drawer open={f !== null} onClose={p.onClose}
      title={f === null ? say(lang, "why")
        : `${say(lang, "why")}: ${formatDate(f.date, lang)}`}
      lede={dept}>
      {f !== null && (
        <div data-testid="staffing-why">
          <h3 className={s.sub}>{say(lang, "rules")}</h3>
          <p>{f.roleId === null
            ? say(lang, "ruleDept", { minimum: f.minimum, dept })
            : say(lang, "ruleRole", { minimum: f.minimum, dept,
              role: f.roleId })}</p>
          {v !== undefined && <p className={s.muted}>
            {say(lang, "ruleSaved", { n: v.version,
              on: formatDate(v.on, lang) })}</p>}
          <p>{say(lang, "sum", { rostered: f.rosteredIds.length,
            off: f.onLeaveIds.length, available: f.available })}</p>
          <h3 className={s.sub}>{say(lang, "onLeave")}</h3>
          <ul className={s.people}>
            {f.onLeaveIds.length === 0 ? <li>{say(lang, "nobody")}</li>
              : f.onLeaveIds.map((id) => <li key={id}>{name(id)}</li>)}
          </ul>
          <h3 className={s.sub}>{say(lang, "rostered")}</h3>
          <ul className={s.people}>
            {f.rosteredIds.length === 0 ? <li>{say(lang, "nobody")}</li>
              : f.rosteredIds.map((id) => <li key={id}>{name(id)}</li>)}
          </ul>
          <p className={s.muted}>{say(lang, "never")}</p>
        </div>)}
    </Drawer>
  );
}

function StaffingScreen() {
  const { lang } = useLocale();
  const { data, state } = useDemo();
  const [ym, setYm] = useState(data.people.asOf.slice(0, 7));
  const [open, setOpen] = useState<StaffingFlag | null>(null);
  if (!mayReadStaffing(state.role)) {
    return (
      <div className={s.frame}>
        <PageHead title={say(lang, "title")} />
        <p className={s.muted}>{say(lang, "outside")}</p>
      </div>);
  }
  const on = staffingSettingOf(state).enabled;
  const mayEdit = state.role === "hr" || state.role === "gm";
  if (!on) {
    return (
      <div className={s.frame}>
        <PageHead title={say(lang, "offTitle")}
          lede={say(lang, "offBody")} />
        {mayEdit && <p><a className={`${b.btn} ${b.primary}`}
          href={hrefOf("staffing", "setup")}>
          {say(lang, "offLink")}</a></p>}
      </div>);
  }
  const flags = staffingFlagsFor(data, state, ym);
  const month = formatMonth(ym, lang);
  return (
    <div className={s.frame}>
      <PageHead title={say(lang, "title")} lede={say(lang, "lede")} />
      {state.role === "manager" && <p className={s.note}>
        {say(lang, "ownDept")}</p>}
      <div className={s.monthNav}>
        <button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={() => setYm(shiftMonth(ym, -1))}>
          {say(lang, "prev")}</button>
        <span className={s.month} aria-live="polite">{month}</span>
        <button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={() => setYm(shiftMonth(ym, 1))}>
          {say(lang, "next")}</button>
      </div>
      {flags.length === 0 ? (
        <div data-testid="staffing-count">
          <Empty compact title={say(lang, "none", { month })} /></div>
      ) : (
        <h2 className={s.sub} data-testid="staffing-count">
          {say(lang, "count", { count: flags.length, month })}</h2>)}
      <ul className={s.list}>
        {flags.map((f) => <Day key={key(f)} flag={f}
          onOpen={() => setOpen(f)} />)}
      </ul>
      <p className={s.muted}>{say(lang, "never")}</p>
      {scopeOf(data, state) !== null && <Why flag={open}
        onClose={() => setOpen(null)} />}
    </div>
  );
}

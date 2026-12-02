import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { Card, SectionHeader } from "../ui/kit";
import { scopeOf } from "./calc";
import { staffingSettingOf } from "./state";
import { say } from "./words";
import s from "./staffing.module.css";

/**
 * The departments the check covers, with the people on the roster and the
 * minimum in force for each ("no minimum set" until HR adds one). It
 * gives the screen and the setup page something to read before any day
 * is flagged or any minimum is added. `all` lists every department (the
 * setup page, for HR and the General manager); otherwise the viewer's
 * own scope.
 */
export function Depts(p: { all?: boolean }) {
  const { lang } = useLocale();
  const { data, state } = useDemo();
  const scope = p.all === true ? null : scopeOf(data, state);
  const mins = staffingSettingOf(state).minimums;
  const people = data.people.people();
  const depts = data.people.departments().filter((d) =>
    scope === null || scope.has(d.id));
  return (
    <Card as="section" labelledBy="staffing-depts-title" informational>
      <SectionHeader id="staffing-depts-title"
        title={say(lang, "deptsHead")} />
      <ul className={s.list} data-testid="staffing-depts">
        {depts.map((d) => {
          const row = mins.find((m) => m.departmentId === d.id &&
            m.roleKey === null);
          return (
            <li key={d.id} className={s.deptLine}>
              {say(lang, row === undefined ? "deptNoMin" : "deptMin", {
                dept: d.name[lang], n: people.filter((x) =>
                  x.departmentId === d.id).length,
                minimum: row?.min ?? 0 })}
            </li>);
        })}
      </ul>
    </Card>
  );
}

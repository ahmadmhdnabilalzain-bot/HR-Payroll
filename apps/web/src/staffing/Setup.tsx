import { useState } from "react";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { useLocale } from "../i18n/LocaleProvider";
import { formatDate } from "../i18n/format";
import b from "../ui/button.module.css";
import { useToast } from "../ui/Toast";
import { Outside } from "../shell/Outside";
import { Empty, PageHead } from "../ui/templates";
import { Card } from "../ui/kit";
import { Depts } from "./Depts";
import { staffingSettingOf, type MinimumRow } from "./state";
import { say } from "./words";
import s from "./staffing.module.css";

const ANY = "";

/**
 * `#/staffing/setup`: switch the check on and set the minimum at work
 * for each department, or for one role of it. Saved as a version. This
 * page always opens, so the check can be switched on from here.
 */
export function StaffingSetup() {
  const { lang } = useLocale();
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const now = staffingSettingOf(state);
  const [on, setOn] = useState(now.enabled);
  const [rows, setRows] = useState<MinimumRow[]>(now.minimums);
  if (state.role !== "hr" && state.role !== "gm") {
    return <Outside />;
  }
  const may = !state.readOnly;
  const depts = data.people.departments();
  const roles = [...new Set(data.people.people().map((p) => p.role.en))]
    .sort();
  const set = (i: number, patch: Partial<MinimumRow>): void =>
    setRows(rows.map((r, j) => j === i ? { ...r, ...patch } : r));
  const last = state.staffingVersions.at(-1);
  return (
    <div className={s.frame}>
      <PageHead title={say(lang, "setTitle")} lede={say(lang, "setLede")} />
      <form className={s.form} onSubmit={(e) => {
        e.preventDefault();
        dispatch({ type: "stf-save", by: personFor(data, state.role),
          on: data.people.asOf, enabled: on, minimums: rows });
        toast.show(say(lang, "saved"));
      }}>
        <Card pad="md">
          <label className={s.choice} data-on={on}>
            <span><input type="checkbox" checked={on} disabled={!may}
              onChange={(e) => setOn(e.target.checked)} />{" "}
            <strong>{say(lang, "switchOn")}</strong></span>
            <span className={s.muted}>{say(lang, "switchHelp")}</span>
          </label>
        </Card>
        <div className={s.rows}>
          {rows.length === 0 && <Empty compact title={say(lang, "rowsNone")} />}
          {rows.map((r, i) => (
            <Card key={`${r.departmentId}|${r.roleKey ?? ""}|${i}`}
              variant="flat" pad="sm" container>
              <div className={s.rowEdit} data-testid="staffing-row">
                <label className={s.field}>{say(lang, "dept")}
                  <select value={r.departmentId} disabled={!may}
                    onChange={(e) => set(i, { departmentId:
                      e.target.value })}>
                    {depts.map((d) => <option key={d.id} value={d.id}>
                      {d.name[lang]}</option>)}
                  </select></label>
                <label className={s.field}>{say(lang, "role")}
                  <select value={r.roleKey ?? ANY} disabled={!may}
                    onChange={(e) => set(i, { roleKey:
                      e.target.value === ANY ? null : e.target.value })}>
                    <option value={ANY}>{say(lang, "anyRole")}</option>
                    {roles.map((x) => <option key={x} value={x}>{x}</option>)}
                  </select></label>
                <label className={s.field}>{say(lang, "min")}
                  <input type="number" min={0} max={500} step={1}
                    value={r.min} disabled={!may} inputMode="numeric"
                    onChange={(e) => set(i, { min:
                      Math.trunc(Number(e.target.value)) })} /></label>
                {may && <button type="button"
                  className={`${b.btn} ${b.secondary}`}
                  onClick={() => setRows(rows.filter((_, j) => j !== i))}>
                  {say(lang, "remove")}</button>}
              </div>
            </Card>))}
        </div>
        {may && depts[0] !== undefined && (
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={() => setRows([...rows, { departmentId:
              depts[0]!.id, roleKey: null, min: 1 }])}>
            {say(lang, "add")}</button>)}
        {may && <button type="submit"
          className={`${b.btn} ${b.primary}`}>{say(lang, "save")}</button>}
      </form>
      <Depts all />
      <p className={s.muted}>{last === undefined ? say(lang, "noVersion")
        : say(lang, "version", { n: last.version,
          on: formatDate(last.on, lang) })}</p>
    </div>
  );
}

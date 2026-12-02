import {
  DAYRULES_BREAK_RULES,
  DAYRULES_DAY_TYPES,
  dayrulesProblems,
  type DayrulesBreakRule,
  type DayrulesDayType,
  type DayrulesPolicy,
  type DayrulesWindow,
} from "@payroll/engine";
import { useState } from "react";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import b from "../ui/button.module.css";
import { Card, SectionHeader } from "../ui/kit";
import { useToast } from "../ui/Toast";
import { PageHead } from "../ui/templates";
import tp from "../ui/templates/templates.module.css";
import { NumField, TimeField } from "./Fields";
import { dayrulesDraftOf, dayrulesVersionOf } from "./state";
import { useDr, type DrKey } from "./text";
import { TryDay } from "./TryDay";
import s from "./dayrules.module.css";

const BR: Record<DayrulesBreakRule, [DrKey, DrKey]> = {
  none: ["set.brNone", "set.brNoneHelp"],
  fixed: ["set.brFixed", "set.brFixedHelp"],
  clocked: ["set.brClocked", "set.brClockedHelp"],
};

/**
 * `#/dayrules`: the client's day and overtime policy. Saving writes a
 * new version (never an edit in place); switching it on is one box.
 * The page always opens for HR and the General manager, whether the
 * policy is on or off.
 */
export function DayrulesSettings() {
  const t = useDr();
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const now = dayrulesVersionOf(state);
  const [p, setP] = useState<DayrulesPolicy>(dayrulesDraftOf(state));
  if (state.role !== "hr" && state.role !== "gm") {
    return <p className={s.muted}>{t("set.outside")}</p>;
  }
  const may = !state.readOnly;
  const set = <K extends keyof DayrulesPolicy>(k: K, v: DayrulesPolicy[K]):
    void => setP((x) => ({ ...x, [k]: v }));
  const win = (k: DayrulesDayType, v: Partial<DayrulesWindow>): void =>
    setP((x) => ({ ...x, windows: { ...x.windows,
      [k]: { ...x.windows[k], ...v } } }));
  const problems = dayrulesProblems(p);
  const save = (): void => {
    if (problems.length > 0) return;
    dispatch({ type: "dyr-policy", by: personFor(data, state.role),
      on: data.people.asOf, policy: p });
    toast.show(t("set.saved", { n: (now?.version ?? 0) + 1 }));
  };
  const num = (id: string, label: DrKey, k: keyof DayrulesPolicy,
    max: number, help?: DrKey) => (
    <NumField id={id} label={t(label)} disabled={!may} max={max}
      value={p[k] as number} onChange={(v) => set(k, Math.round(v) as never)}
      {...(help === undefined ? {} : { help: t(help) })} />);
  return (
    <div className={tp.page}>
      <PageHead title={t("set.title")} lede={t("set.lede")} />
      <Card pad="sm" informational>
        <p className={s.client}>{t("set.client")}</p>
      </Card>
      <form className={s.form} onSubmit={(e) => {
        e.preventDefault();
        save();
      }}>
        <Card pad="md" className={s.group}>
          <fieldset className={s.form}>
            <legend><strong>{t("set.day")}</strong></legend>
            <div className={s.fields}>
              {num("dr-std", "set.std", "standardMinutes", 1440)}
              {num("dr-break", "set.break", "breakMinutes", 480)}
              {num("dr-after", "set.breakAfter", "breakAfterMinutes", 1440)}
            </div>
            <strong>{t("set.breakRule")}</strong>
            {DAYRULES_BREAK_RULES.map((k) => (
              <Card key={k} pad="sm" container
                variant={p.breakRule === k ? "tinted" : "flat"}
                tone={p.breakRule === k ? "accent" : undefined}>
                <label className={s.choice}
                  data-on={p.breakRule === k}>
                  <span><input type="radio" name="dr-break-rule" value={k}
                    checked={p.breakRule === k} disabled={!may}
                    onChange={() => set("breakRule", k)} />{" "}
                  <strong>{t(BR[k][0])}</strong></span>
                  <span className={s.muted}>{t(BR[k][1])}</span>
                </label>
              </Card>))}
          </fieldset>
        </Card>
        <Card pad="md" className={s.group}>
          <fieldset className={s.form}>
            <legend><strong>{t("set.half")}</strong></legend>
            <div className={s.fields}>
              {num("dr-halfmin", "set.halfMin", "halfMinMinutes", 1440)}
              {num("dr-halflen", "set.halfLen", "halfDayMinutes", 1440)}
              <NumField id="dr-absent" label={t("set.absent")} step={0.25}
                max={10} disabled={!may} help={t("set.absentHelp")}
                value={p.absentPayCentiDays / 100}
                onChange={(v) => set("absentPayCentiDays",
                  Math.round(v * 100))} />
            </div>
            <p className={s.muted}>{t("set.halfHelp")}</p>
          </fieldset>
        </Card>
        <Card pad="md" className={s.group}>
          <fieldset className={s.form}>
            <legend><strong>{t("set.ot")}</strong></legend>
            <p className={s.muted}>{t("set.otHelp")}</p>
            {DAYRULES_DAY_TYPES.map((k) => (
              <Card key={k} pad="sm" container
                variant={p.windows[k].on ? "tinted" : "flat"}
                tone={p.windows[k].on ? "accent" : undefined}>
                <div className={s.choice} data-on={p.windows[k].on}>
                  <label><input type="checkbox" checked={p.windows[k].on}
                    disabled={!may} id={`dr-win-${k}`}
                    onChange={(e) => win(k, { on: e.target.checked })} />{" "}
                  <strong>{t(`set.win.${k}`)}</strong>{" "}
                  <span className={s.muted}>{t("set.winOn")}</span></label>
                  <div className={s.fields}>
                    <TimeField id={`dr-from-${k}`} label={t("set.winFrom")}
                      value={p.windows[k].from} disabled={!may}
                      onChange={(v) => win(k, { from: v ?? 0 })} />
                    <TimeField id={`dr-to-${k}`} label={t("set.winTo")}
                      value={p.windows[k].to} disabled={!may}
                      onChange={(v) => win(k, { to: v ?? 0 })} />
                  </div>
                </div>
              </Card>))}
          </fieldset>
        </Card>
        <Card pad="md" className={s.group}>
          <fieldset className={s.form}>
            <legend><strong>{t("set.prem")}</strong></legend>
            <div className={s.fields}>
              <NumField id="dr-ot" label={t("set.premOt")} step={0.05}
                min={1} max={5} disabled={!may}
                value={p.overtimeBps / 10000}
                onChange={(v) => set("overtimeBps", Math.round(v * 10000))} />
              <NumField id="dr-hol" label={t("set.premHoliday")} step={0.05}
                min={1} max={5} disabled={!may}
                value={p.holidayBps / 10000}
                onChange={(v) => set("holidayBps", Math.round(v * 10000))} />
              <NumField id="dr-night" label={t("set.premNight")} step={1}
                max={500} disabled={!may} value={p.nightBps / 100}
                onChange={(v) => set("nightBps", Math.round(v * 100))} />
              <TimeField id="dr-nfrom" label={t("set.nightFrom")}
                value={p.nightFrom} disabled={!may}
                onChange={(v) => set("nightFrom", v ?? 0)} />
              <TimeField id="dr-nto" label={t("set.nightTo")}
                value={p.nightTo} disabled={!may}
                onChange={(v) => set("nightTo", v ?? 0)} />
            </div>
            <p className={s.muted}>{t("set.premHelp")}</p>
          </fieldset>
        </Card>
        <Card pad="md" className={s.group}>
          <fieldset className={s.form}>
            <legend><strong>{t("set.tol")}</strong></legend>
            <div className={s.fields}>
              {num("dr-tol", "set.tolMin", "toleranceMinutes", 120,
                "set.tolHelp")}
              {num("dr-gl", "set.graceLate", "graceLateMinutes", 120)}
              {num("dr-ge", "set.graceEarly", "graceEarlyMinutes", 120,
                "set.graceHelp")}
            </div>
          </fieldset>
        </Card>
        {problems.length > 0 && (
          <div role="alert">
            <Card variant="tinted" tone="attention" pad="sm">
              <strong>{t("set.pFix")}</strong>
              <ul className={s.problemList}>{problems.map((c) => (
                <li key={c}>{t(`set.p.${c}` as DrKey)}</li>))}</ul>
            </Card>
          </div>)}
        <div className={s.actions}>
          {may && <button type="submit" disabled={problems.length > 0}
            className={`${b.btn} ${b.primary}`}>{t("set.save")}</button>}
          {!may && <p className={s.muted}>{t("set.readOnly")}</p>}
        </div>
      </form>
      <Card pad="sm" informational>
        <p className={s.note} data-testid="dr-version">
          {now === null ? t("set.none") : t("set.version", { n: now.version,
            on: now.on })}</p>
      </Card>
      {state.dayrulesPolicy.length > 0 && (
        <Card as="section" pad="md" informational labelledBy="dr-hist">
          <SectionHeader id="dr-hist" title={t("set.history")} />
          <ul className={s.hist}>
            {[...state.dayrulesPolicy].reverse().map((v) => (
              <li key={v.version}>{t("set.histLine", { n: v.version,
                on: v.on })}</li>))}
          </ul>
        </Card>)}
      <p><a className={`${b.btn} ${b.secondary}`}
        href={hrefOf("dayrules", "days")}>{t("set.openDays")}</a></p>
      <TryDay policy={p} version={(now?.version ?? 0) + 1}
        note={t("try.draftNote")} />
    </div>
  );
}

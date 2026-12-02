import { useState } from "react";
import type { PatternAssignment, RoleKey, Target }
  from "../demo/data/shifts-types";
import type { DemoData } from "../demo/data/types";
import { item } from "../demo/shifts-state";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import type { T } from "../i18n/t";
import b from "../ui/button.module.css";
import { StatusPill } from "../ui/templates";
import { useShiftsAct } from "./act";
import { buildView, type Scope } from "./model";
import { audit, Ids } from "./ops";
import { Frame } from "./parts";
import { RotationPlan } from "./RotationPlan";
import { RotationTemplates } from "./RotationTemplates";
import type { Where } from "./route";
import s from "./shifts.module.css";
import { Card } from "../ui/kit";

const label = (d: DemoData, t: T, id: string | null): string => id === null
  ? t("swShifts.ptOff") : d.shifts.shifts.find((x) => x.id === id)?.label
    ?? id;

function targetWords(d: DemoData, t: T, to: Target): string {
  return to.type === "person" ? d.shifts.people.find((x) => x.id === to.id)
    ?.name ?? to.id : t("swShifts.ptGroup", {
    branch: d.shifts.branch(to.branchId).name,
    role: d.shifts.roleWord[to.role].toLowerCase() });
}

function Library() {
  const { t } = useLocale();
  const { data: d } = useDemo();
  return (
    <section className={s.section} aria-labelledby="lib-h">
      <h2 className={s.h2} id="lib-h">{t("swShifts.ptLibHead")}</h2>
      <Card pad="none" container><ul className={s.list}>
        {d.shifts.patterns.map((x) => (
          <li key={x.id} className={s.item}>
            <div className={s.itemHead}><strong>{x.name}</strong>
              <StatusPill tone="neutral">{x.kind}</StatusPill></div>
            <span className={s.muted}>{x.note}</span>
            <div className={s.scroll}><table className={s.grid}>
              <caption className="visually-hidden">{t("swShifts.ptCaption", {
                name: x.name })}</caption>
              <thead><tr><th scope="col">{t("swShifts.ptWeek")}</th>{([
                "swShifts.ptMon", "swShifts.ptTue", "swShifts.ptWed",
                "swShifts.ptThu", "swShifts.ptFri"] as const).map((w) => (
                <th key={w} scope="col">{t(w)}</th>))}
              </tr></thead>
              <tbody>{x.weeks.map((wk, i) => (
                <tr key={String(i)}><th scope="row">{i + 1}</th>
                  {wk.slice(0, 5).map((c, j) => <td key={String(j)}>
                    {label(d, t, c)}</td>)}</tr>))}</tbody>
            </table></div>
          </li>
        ))}
      </ul></Card>
    </section>
  );
}

function Assign(p: { where: Where }) {
  const { t } = useLocale();
  const { data: d, state } = useDemo();
  const act = useShiftsAct();
  const v = buildView(d, state.shifts);
  const groups = d.shifts.branches.flatMap((br) => [...new Set(
    d.shifts.people.filter((x) => x.branchId === br.id).map((x) => x.role))]
    .map((r) => `g|${br.id}|${r}`));
  const [pattern, setPattern] = useState("P-ROT3");
  const [target, setTarget] = useState(`g|${p.where.branchId}|teller`);
  const [offset, setOffset] = useState(0);
  const [stagger, setStagger] = useState(1);
  const toTarget = (x: string): Target => {
    const [k, a, r] = x.split("|");
    return k === "p" ? { type: "person", id: a! } : { type: "group",
      branchId: a!, role: r as RoleKey };
  };
  const go = (): void => {
    const ids = new Ids(state.shifts.nextN);
    const rec: PatternAssignment = { id: ids.take("pa"),
      target: toTarget(target), patternId: pattern, startMonday: d.shifts
        .from, offsetWeeks: offset, staggerWeeks: stagger };
    act([{ k: "push", f: "assignAdd", v: item(rec) }, ids.op()],
      audit("time.pattern-assigned", `{who} assigned the ${d.shifts.patterns
        .find((x) => x.id === pattern)!.name} pattern to ${targetWords(d,
        t, rec.target)}. The roster is made again for 8 weeks.`, "pattern",
      rec.id, "Pattern assignment"), "Pattern assigned. The roster for " +
      "8 weeks is made again.");
  };
  return (
    <section className={s.section} aria-labelledby="asg-h">
      <h2 className={s.h2} id="asg-h">{t("swShifts.ptAssignHead")}</h2>
      <p className={s.muted}>{t("swShifts.ptAssignHelp", {
        date: d.shifts.lib.dayWord(d.shifts.from) })}</p>
      <div className={s.form}>
        <label className={s.field}><span>{t("swShifts.ptFPattern")}</span>
          <select value={pattern} onChange={(e) => setPattern(
            e.target.value)}>{d.shifts.patterns.map((x) => (
            <option key={x.id} value={x.id}>{x.name}</option>))}</select>
        </label>
        <label className={s.field}><span>{t("swShifts.ptFFor")}</span>
          <select value={target} onChange={(e) => setTarget(
            e.target.value)}>
            {groups.map((g) => { const tg = toTarget(g); return (
              <option key={g} value={g}>{targetWords(d, t, tg)}</option>);
            })}
            {d.shifts.people.map((x) => <option key={x.id}
              value={`p|${x.id}`}>{x.name}</option>)}
          </select></label>
        <label className={s.field}><span>{t("swShifts.ptFStart")}</span>
          <input type="number" min={0} max={3} value={offset}
            onChange={(e) => setOffset(Number(e.target.value))} /></label>
        <label className={s.field}><span>{t("swShifts.ptFStagger")}</span>
          <input type="number" min={0} max={3} value={stagger}
            onChange={(e) => setStagger(Number(e.target.value))} /></label>
        <button type="button" className={`${b.btn} ${b.primary}`}
          onClick={go}>{t("swShifts.ptAssignBtn")}</button>
      </div>
      <Card pad="none" container><ul className={s.list}>
        {v.assignments.map((a) => (
          <li key={a.id} className={s.item}>
            <div className={s.itemHead}>
              <span><strong>{targetWords(d, t, a.target)}</strong>
                {t("swShifts.ptAssignLine", { pattern: d.shifts.patterns
                  .find((x) => x.id === a.patternId)!.name,
                offset: a.offsetWeeks, stagger: a.staggerWeeks })}</span>
              <button type="button" className={`${b.btn} ${b.quiet}`}
                onClick={() => act([{ k: "mark", f: "assignDrop", v: a.id }],
                  audit("time.pattern-removed", "{who} removed a pattern " +
                    `assignment for ${targetWords(d, t, a.target)}.`,
                  "pattern", a.id, "Pattern assignment"),
                "Assignment removed.")}>{t("swShifts.ptRemove")}</button>
            </div>
          </li>
        ))}
      </ul></Card>
    </section>
  );
}

function Ramadan() {
  const { t } = useLocale();
  const { data: d, state } = useDemo();
  const act = useShiftsAct();
  const cur = state.shifts.ramadan;
  const [from, setFrom] = useState(cur?.from ?? "");
  const [to, setTo] = useState(cur?.to ?? "");
  const n = buildView(d, state.shifts).rows.reduce((t, r) => t +
    r.cells.filter((c) => c.ramadan && c.kind === "shift").length, 0);
  const save = (v: { from: string; to: string } | null): void =>
    act([{ k: "set", f: "ramadan", v }], audit("time.ramadan-set", v === null
      ? "{who} cleared the Ramadan dates." : `{who} entered the Ramadan ` +
        `dates: ${v.from} to ${v.to}.`, "setting", "ramadan",
    "Ramadan dates"), v === null ? "Ramadan dates cleared."
      : "Ramadan hours are on the roster for those dates.");
  return (
    <section className={s.section} aria-labelledby="ram-h">
      <h2 className={s.h2} id="ram-h">{t("swShifts.ptRamHead")}</h2>
      <p className={s.muted}>{t("swShifts.ptRamHelp")}{" "}
        {cur === null ? t("swShifts.ptRamNone")
          : t("swShifts.ptRamOn", { n: String(n) })}</p>
      <div className={s.form}>
        <label className={s.field}><span>{t("swShifts.ptFrom")}</span><input
          type="date" value={from} onChange={(e) => setFrom(
            e.target.value)} /></label>
        <label className={s.field}><span>{t("swShifts.ptTo")}</span><input
          type="date" value={to} onChange={(e) => setTo(
            e.target.value)} /></label>
        <button type="button" className={`${b.btn} ${b.primary}`}
          disabled={from === "" || to === "" || to < from}
          onClick={() => save({ from, to })}>{t("swShifts.ptUse")}
        </button>
        {cur !== null && <button type="button" className={`${b.btn} ${b.quiet}`}
          onClick={() => { setFrom(""); setTo(""); save(null); }}>{t(
            "swShifts.ptClear")}</button>}
      </div>
    </section>
  );
}

function Settings() {
  const { t } = useLocale();
  const { data: d, state } = useDemo();
  const act = useShiftsAct();
  const cur = buildView(d, state.shifts).settings;
  const pack = d.shifts.defaultSettings().weeklyCapMinutes;
  const [rest, setRest] = useState(String(cur.minRestMinutes / 60));
  const [cap, setCap] = useState(String(cur.weeklyCapMinutes / 60));
  const ok = Number(rest) >= 0 && Number(cap) > 0 && Number(cap) * 60 <= pack;
  return (
    <section className={s.section} aria-labelledby="set-h">
      <h2 className={s.h2} id="set-h">{t("swShifts.ptSetHead")}</h2>
      <p className={s.muted}>{t("swShifts.ptSetHelp", {
        hours: pack / 60 })}</p>
      <div className={s.form}>
        <label className={s.field}><span>{t("swShifts.ptFRest")}</span>
          <input type="number" min={0} step={0.5} value={rest}
            onChange={(e) => setRest(e.target.value)} /></label>
        <label className={s.field}><span>{t("swShifts.ptFMax")}</span>
          <input type="number" min={1} max={pack / 60} step={0.5} value={cap}
            onChange={(e) => setCap(e.target.value)} /></label>
        <button type="button" className={`${b.btn} ${b.primary}`}
          disabled={!ok} onClick={() => act([{ k: "set", f: "settings",
            v: { minRestMinutes: Math.round(Number(rest) * 60),
              weeklyCapMinutes: Math.round(Number(cap) * 60) } }],
          audit("time.shift-settings", "{who} changed the shift check " +
            "settings.", "setting", "shift-settings", "Shift settings"),
          "Settings saved. The checks run again.")}>{t("swShifts.ptSave")}
        </button>
      </div>
    </section>
  );
}

export function Patterns(p: { where: Where; scope: Scope }) {
  const { t } = useLocale();
  const mayEdit = p.scope.canPlan(p.where.branchId);
  return (
    <Frame where={p.where} scope={p.scope} pick="branch"
      title={t("swShifts.ptTitle")}
      lede={t("swShifts.ptLede")}>
      <Library />
      <RotationTemplates may={mayEdit} />
      <RotationPlan where={p.where} scope={p.scope} />
      {mayEdit ? <><Assign where={p.where} /><Ramadan /><Settings /></>
        : <p className={s.muted}>{t("swShifts.ptNoEdit")}</p>}
    </Frame>
  );
}

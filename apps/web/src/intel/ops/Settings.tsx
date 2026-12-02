import { useState } from "react";
import type { OpsSector, OpsSettings } from "../../demo/intel-ops-state";
import { useDemo } from "../../demo/state";
import { useLocale } from "../../i18n/LocaleProvider";
import type { MessageKey } from "../../i18n/t";
import { audit } from "../../shifts/ops";
import { useShiftsAct } from "../../shifts/act";
import b from "../../ui/button.module.css";
import { useToast } from "../../ui/Toast";
import { defaultOn, enabled, OPS_MODULES, type OpsModuleId }
  from "./ops-modules";
import { NotAvailable, Page, useOps } from "./ui";
import s from "./ops.module.css";
import { Card } from "../../ui/kit";

const SECTORS: readonly { id: OpsSector; label: MessageKey }[] = [
  { id: "bank", label: "swIntelOps.setSectorBank" },
  { id: "insurer", label: "swIntelOps.setSectorInsurer" },
  { id: "sme", label: "swIntelOps.setSectorSme" }];

/** `#/intel/ops-settings`: HR's switches and the company's own rules. */
export function Settings() {
  const c = useOps();
  const { t } = useLocale();
  const { dispatch } = useDemo();
  const toast = useToast();
  const set = c.set;
  if (c.viewer.role !== "hr" || c.viewer.readOnly) return <NotAvailable />;
  const change = (patch: Partial<OpsSettings>, said: string): void => {
    const was: Partial<OpsSettings> = {};
    for (const k of Object.keys(patch) as (keyof OpsSettings)[]) {
      (was as Record<string, unknown>)[k] = set[k];
    }
    dispatch({ type: "ops-set", patch });
    toast.show(said, () => dispatch({ type: "ops-set", patch: was }));
  };
  return (
    <Page id="intel-set" title={t("swIntelOps.insightTitle")}
      state={{ word: t("swW2B.setModulesOn", {
        n: String(OPS_MODULES.filter((m) => enabled(set, m.id)).length),
        total: String(OPS_MODULES.length) }) }}
      lede={t("swIntelOps.setLede")}>
      <section className={s.section} aria-labelledby="set-sector">
        <h2 className={s.h2} id="set-sector">{t("swIntelOps.setProfile")}</h2>
        <label className={s.field}>
          <span>{t("swIntelOps.setSectorLabel")}</span>
          <select className={s.input} value={set.sector}
            onChange={(e) => change({ sector: e.target.value as OpsSector },
              t("swIntelOps.setSectorChanged"))}>
            {SECTORS.map((x) => (
              <option key={x.id} value={x.id}>{t(x.label)}</option>))}
          </select>
        </label>
        <label className={s.check}>
          <input type="checkbox" checked={set.demo}
            onChange={(e) => change({ demo: e.target.checked },
              e.target.checked ? t("swIntelOps.setDemoOn")
                : t("swIntelOps.setDemoOff"))} />
          {t("swIntelOps.setDemoLabel")}
        </label>
      </section>
      <Switches />
      <Holidays />
      <Ramadan />
      <Prayer />
      <Limits />
    </Page>
  );
}

function Switches() {
  const c = useOps();
  const { t } = useLocale();
  const { dispatch } = useDemo();
  const toast = useToast();
  const flip = (id: OpsModuleId, on: boolean): void => {
    const was = c.set.on[id];
    dispatch({ type: "ops-set", patch: { on: { ...c.set.on, [id]: on } } });
    toast.show(t(on ? "swIntelOps.setSwitchedOn"
      : "swIntelOps.setSwitchedOff"), () => {
      const { [id]: _gone, ...rest } = c.set.on;
      dispatch({ type: "ops-set", patch: { on: was === undefined ? rest
        : { ...c.set.on, [id]: was } } });
    });
  };
  return (
    <section className={s.section} aria-labelledby="set-mods">
      <h2 className={s.h2} id="set-mods">{t("swIntelOps.setModules")}</h2>
      <p className={s.muted}>{t("swIntelOps.setModulesNote")}</p>
      <ul className={s.list}>
        {OPS_MODULES.map((m) => {
          const on = enabled(c.set, m.id);
          const def = defaultOn(m, c.set);
          return (
            <Card as="li" pad="none" container key={m.id} className={s.card}>
              <label className={s.check}>
                <input type="checkbox" checked={on}
                  onChange={(e) => flip(m.id, e.target.checked)} />
                <strong>{m.title}</strong>
              </label>
              <p className={s.meta}>
                {[t(def ? "swIntelOps.setStartsOn"
                  : "swIntelOps.setStartsOff"),
                m.gated ? t("swIntelOps.setGated", { register: m.register })
                  : t("swIntelOps.setRegister", { register: m.register }),
                m.needsConnector.length > 0 ? t("swIntelOps.setSeams",
                  { list: m.needsConnector.join(", ") }) : ""]
                  .filter((x) => x !== "").join(" ")}
              </p>
            </Card>);
        })}
      </ul>
    </section>
  );
}

function Holidays() {
  const c = useOps();
  const { t } = useLocale();
  const { dispatch } = useDemo();
  const toast = useToast();
  const [date, setDate] = useState("");
  const [name, setName] = useState("");
  const [source, setSource] = useState("");
  const rows = [...c.d.intelOps.holidays, ...c.set.holidayAdd]
    .filter((h) => !c.set.holidayDrop.includes(h.id));
  const add = (): void => {
    if (date === "" || name.trim() === "" || source.trim() === "") return;
    const id = `hol-new-${String(c.set.holidayAdd.length + 1)}`;
    const before = c.set.holidayAdd;
    dispatch({ type: "ops-set", patch: { holidayAdd: [...before,
      { id, date, name: name.trim(), source: source.trim() }] } });
    toast.show(t("swIntelOps.setHolidayAdded"), () => dispatch({
      type: "ops-set",
      patch: { holidayAdd: before } }));
    setDate(""); setName(""); setSource("");
  };
  const drop = (id: string): void => {
    const before = c.set.holidayDrop;
    dispatch({ type: "ops-set", patch: { holidayDrop: [...before, id] } });
    toast.show(t("swIntelOps.setHolidayRemoved"), () => dispatch({
      type: "ops-set",
      patch: { holidayDrop: before } }));
  };
  return (
    <section className={s.section} aria-labelledby="set-hol">
      <h2 className={s.h2} id="set-hol">{t("swIntelOps.setHolidays")}</h2>
      <p className={s.muted}>{t("swIntelOps.setHolidaysNote")}</p>
      <ul className={s.list}>
        {rows.map((h) => (
          <Card as="li" pad="none" container key={h.id} className={s.card}>
            <div className={s.cardHead}>
              <strong>{h.date}: {h.name}</strong>
              <button type="button" className={`${b.btn} ${b.quiet}`}
                onClick={() => drop(h.id)}>
                {t("swIntelOps.cmnRemove")}</button>
            </div>
            <p className={s.meta}>{t("swIntelOps.setSource",
              { source: h.source })}</p>
          </Card>))}
        {rows.length === 0 && (
          <li className={s.muted}>{t("swIntelOps.cmnNoDates")}</li>)}
      </ul>
      <div className={s.row}>
        <label className={s.field}><span>{t("swIntelOps.cmnDate")}</span>
          <input type="date" className={s.input} value={date}
            onChange={(e) => setDate(e.target.value)} /></label>
        <label className={s.field}><span>{t("swIntelOps.setName")}</span>
          <input className={s.input} value={name}
            onChange={(e) => setName(e.target.value)} /></label>
        <label className={s.field}>
          <span>{t("swIntelOps.cmnWhereRead")}</span>
          <input className={s.input} value={source}
            onChange={(e) => setSource(e.target.value)} /></label>
        <button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={add}>{t("swIntelOps.setAddDate")}</button>
      </div>
    </section>
  );
}

function Ramadan() {
  const c = useOps();
  const { t } = useLocale();
  const act = useShiftsAct();
  const cur = c.s.shifts.ramadan;
  const [from, setFrom] = useState(cur?.from ?? "");
  const [to, setTo] = useState(cur?.to ?? "");
  const save = (v: { from: string; to: string } | null): void =>
    act([{ k: "set", f: "ramadan", v }], audit("time.ramadan-set",
      v === null ? "{who} cleared the Ramadan dates." : "{who} entered " +
        `the Ramadan dates: ${v.from} to ${v.to}.`, "setting", "ramadan",
    "Ramadan dates"), v === null ? t("swIntelOps.setRamCleared")
      : t("swIntelOps.setRamSaved"));
  const cut = c.d.intelOps.ramadanCut(from === "" ? c.asOf : from);
  return (
    <section className={s.section} aria-labelledby="set-ram">
      <h2 className={s.h2} id="set-ram">{t("swIntelOps.ramadanDates")}</h2>
      <p className={s.muted}>{t("swIntelOps.setRamIntro",
        { hours: String(cut / 60) })} {cur === null
        ? t("swIntelOps.cmnNoDates") : t("swIntelOps.setRamEntered",
          { from: cur.from, to: cur.to })}</p>
      <div className={s.row}>
        <label className={s.field}><span>{t("swIntelOps.cmnFrom")}</span>
          <input type="date" className={s.input} value={from}
            onChange={(e) => setFrom(e.target.value)} /></label>
        <label className={s.field}><span>{t("swIntelOps.cmnTo")}</span>
          <input type="date" className={s.input} value={to}
            onChange={(e) => setTo(e.target.value)} /></label>
        <button type="button" className={`${b.btn} ${b.secondary}`}
          disabled={from === "" || to === "" || to < from}
          onClick={() => save({ from, to })}>
          {t("swIntelOps.setSaveDates")}</button>
        <button type="button" className={`${b.btn} ${b.quiet}`}
          disabled={cur === null} onClick={() => save(null)}>
          {t("swIntelOps.cmnClear")}</button>
      </div>
    </section>
  );
}

function Prayer() {
  const c = useOps();
  const { t } = useLocale();
  const { dispatch } = useDemo();
  const toast = useToast();
  const p = c.set.prayer;
  const put = (next: typeof p, said: string): void => {
    dispatch({ type: "ops-set", patch: { prayer: next } });
    toast.show(said, () => dispatch({ type: "ops-set",
      patch: { prayer: p } }));
  };
  return (
    <section className={s.section} aria-labelledby="set-pray">
      <h2 className={s.h2} id="set-pray">{t("swIntelOps.prayerWindow")}</h2>
      <p className={s.muted}>{t("swIntelOps.setPrayerNote")}</p>
      <label className={s.check}>
        <input type="checkbox" checked={p.on}
          onChange={(e) => put({ ...p, on: e.target.checked },
            e.target.checked ? t("swIntelOps.setPrayerOn")
              : t("swIntelOps.setPrayerOff"))} />
        {t("swIntelOps.setPrayerWarn")}
      </label>
      <div className={s.row}>
        <label className={s.field}>
          <span>{t("swIntelOps.setWindowStarts")}</span>
          <input type="time" className={s.input} value={p.start}
            onChange={(e) => put({ ...p, start: e.target.value },
              t("swIntelOps.setWindowStartSaved"))} /></label>
        <label className={s.field}><span>{t("swIntelOps.setWindowEnds")}</span>
          <input type="time" className={s.input} value={p.end}
            onChange={(e) => put({ ...p, end: e.target.value },
              t("swIntelOps.setWindowEndSaved"))} /></label>
      </div>
    </section>
  );
}

function Limits() {
  const c = useOps();
  const { t } = useLocale();
  const { dispatch } = useDemo();
  const toast = useToast();
  const set = c.set;
  const [perRoom, setPerRoom] = useState(String(set.municipal?.perRoom ?? ""));
  const [source, setSource] = useState(set.municipal?.source ?? "");
  const put = (patch: Partial<OpsSettings>, said: string): void => {
    const was: Partial<OpsSettings> = {};
    for (const k of Object.keys(patch) as (keyof OpsSettings)[]) {
      (was as Record<string, unknown>)[k] = set[k];
    }
    dispatch({ type: "ops-set", patch });
    toast.show(said, () => dispatch({ type: "ops-set", patch: was }));
  };
  const num = (v: string, min: number): number =>
    Math.max(min, Math.floor(Number(v) || min));
  return (
    <section className={s.section} aria-labelledby="set-lim">
      <h2 className={s.h2} id="set-lim">{t("swIntelOps.setLimits")}</h2>
      <div className={s.row}>
        <label className={s.field}><span>{t("swIntelOps.setReorderDays")}</span>
          <input type="number" min={1} className={s.input}
            value={set.reorderDays} onChange={(e) => put({ reorderDays:
              num(e.target.value, 1) },
              t("swIntelOps.setReorderSaved"))} /></label>
        <label className={s.field}><span>{t("swIntelOps.setCreepItems")}</span>
          <input type="number" min={1} className={s.input}
            value={set.creep.minItems} onChange={(e) => put({ creep: {
              ...set.creep, minItems: num(e.target.value, 1) } },
            t("swIntelOps.setCreepItemsSaved"))} /></label>
        <label className={s.field}><span>{t("swIntelOps.setCreepShare")}</span>
          <input type="number" min={1} max={100} className={s.input}
            value={set.creep.sharePct} onChange={(e) => put({ creep: {
              ...set.creep, sharePct: Math.min(100, num(e.target.value,
                1)) } }, t("swIntelOps.setCreepShareSaved"))} /></label>
        <label className={s.field}><span>{t("swIntelOps.setTenure")}</span>
          <input type="number" min={1} className={s.input}
            value={set.tenureMonths} onChange={(e) => put({ tenureMonths:
              num(e.target.value, 1) },
              t("swIntelOps.setTenureSaved"))} /></label>
      </div>
      <h3 className={s.groupTitle}>{t("swIntelOps.setMunicipal")}</h3>
      <p className={s.muted}>{t("swIntelOps.setMunicipalNote")}</p>
      <div className={s.row}>
        <label className={s.field}><span>{t("swIntelOps.setPerRoom")}</span>
          <input type="number" min={1} className={s.input} value={perRoom}
            onChange={(e) => setPerRoom(e.target.value)} /></label>
        <label className={s.field}>
          <span>{t("swIntelOps.cmnWhereRead")}</span>
          <input className={s.input} value={source}
            onChange={(e) => setSource(e.target.value)} /></label>
        <button type="button" className={`${b.btn} ${b.secondary}`}
          disabled={Number(perRoom) < 1 || source.trim() === ""}
          onClick={() => put({ municipal: { perRoom: Number(perRoom),
            source: source.trim() } }, t("swIntelOps.setLimitSaved"))}>
          {t("swIntelOps.setSaveLimit")}</button>
        <button type="button" className={`${b.btn} ${b.quiet}`}
          disabled={set.municipal === null}
          onClick={() => { setPerRoom(""); setSource("");
            put({ municipal: null },
              t("swIntelOps.setLimitCleared")); }}>
          {t("swIntelOps.cmnClear")}</button>
      </div>
    </section>
  );
}

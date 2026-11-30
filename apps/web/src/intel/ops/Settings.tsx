import { useState } from "react";
import type { OpsSector, OpsSettings } from "../../demo/intel-ops-state";
import { useDemo } from "../../demo/state";
import { audit } from "../../shifts/ops";
import { useShiftsAct } from "../../shifts/act";
import b from "../../ui/button.module.css";
import { useToast } from "../../ui/Toast";
import { defaultOn, enabled, OPS_MODULES, type OpsModuleId }
  from "./ops-modules";
import { NotAvailable, Page, useOps } from "./ui";
import s from "./ops.module.css";

const SECTORS: readonly { id: OpsSector; label: string }[] = [
  { id: "bank", label: "Bank" }, { id: "insurer", label: "Insurer" },
  { id: "sme", label: "Field business (hospitality, logistics, " +
    "construction, retail)" }];

/** `#/intel/ops-settings`: HR's switches and the company's own rules. */
export function Settings() {
  const c = useOps();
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
    <Page id="intel-set" title="Insight and operations"
      state={{ word: `${String(OPS_MODULES.filter((m) =>
        enabled(set, m.id)).length)} of ${String(OPS_MODULES.length)} on` }}
      lede="Switch modules on or off, and enter the dates and limits your
        company follows. Nothing here is built in as official.">
      <section className={s.section} aria-labelledby="set-sector">
        <h2 className={s.h2} id="set-sector">Company profile</h2>
        <label className={s.field}>
          <span>Sector profile (sets which modules start on)</span>
          <select className={s.input} value={set.sector}
            onChange={(e) => change({ sector: e.target.value as OpsSector },
              "Sector profile changed.")}>
            {SECTORS.map((x) => (
              <option key={x.id} value={x.id}>{x.label}</option>))}
          </select>
        </label>
        <label className={s.check}>
          <input type="checkbox" checked={set.demo}
            onChange={(e) => change({ demo: e.target.checked },
              e.target.checked ? "Demo company: held-back modules are on."
                : "Real tenant: held-back modules start off.")} />
          Demo company (holds back nothing; a real tenant starts the
          modules marked gated off)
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
  const { dispatch } = useDemo();
  const toast = useToast();
  const flip = (id: OpsModuleId, on: boolean): void => {
    const was = c.set.on[id];
    dispatch({ type: "ops-set", patch: { on: { ...c.set.on, [id]: on } } });
    toast.show(`${on ? "Switched on" : "Switched off"}.`, () => {
      const { [id]: _gone, ...rest } = c.set.on;
      dispatch({ type: "ops-set", patch: { on: was === undefined ? rest
        : { ...c.set.on, [id]: was } } });
    });
  };
  return (
    <section className={s.section} aria-labelledby="set-mods">
      <h2 className={s.h2} id="set-mods">Modules</h2>
      <p className={s.muted}>A module that is off leaves no menu entry, no
        search result and no page. Its data stays and returns when it is
        switched on.</p>
      <ul className={s.list}>
        {OPS_MODULES.map((m) => {
          const on = enabled(c.set, m.id);
          const def = defaultOn(m, c.set);
          return (
            <li key={m.id} className={s.card}>
              <label className={s.check}>
                <input type="checkbox" checked={on}
                  onChange={(e) => flip(m.id, e.target.checked)} />
                <strong>{m.title}</strong>
              </label>
              <p className={s.meta}>
                {`Starts ${def ? "on" : "off"} for this profile. `}
                {m.gated ? `Held back for a real tenant (legal register ` +
                  `${m.register}).` : `Legal register ${m.register}.`}
                {m.needsConnector.length > 0 ? ` Connector seams, not ` +
                  `connected: ${m.needsConnector.join(", ")}.` : ""}
              </p>
            </li>);
        })}
      </ul>
    </section>
  );
}

function Holidays() {
  const c = useOps();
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
    toast.show("Holiday date entered.", () => dispatch({ type: "ops-set",
      patch: { holidayAdd: before } }));
    setDate(""); setName(""); setSource("");
  };
  const drop = (id: string): void => {
    const before = c.set.holidayDrop;
    dispatch({ type: "ops-set", patch: { holidayDrop: [...before, id] } });
    toast.show("Holiday date removed.", () => dispatch({ type: "ops-set",
      patch: { holidayDrop: before } }));
  };
  return (
    <section className={s.section} aria-labelledby="set-hol">
      <h2 className={s.h2} id="set-hol">Public holidays your company
        follows</h2>
      <p className={s.muted}>Enter each official date with where you read
        it (the announcement). Nothing is built in: with no date entered,
        the calendar check says nothing about holidays.</p>
      <ul className={s.list}>
        {rows.map((h) => (
          <li key={h.id} className={s.card}>
            <div className={s.cardHead}>
              <strong>{h.date}: {h.name}</strong>
              <button type="button" className={`${b.btn} ${b.quiet}`}
                onClick={() => drop(h.id)}>Remove</button>
            </div>
            <p className={s.meta}>Source: {h.source}</p>
          </li>))}
        {rows.length === 0 && <li className={s.muted}>No dates entered.</li>}
      </ul>
      <div className={s.row}>
        <label className={s.field}><span>Date</span>
          <input type="date" className={s.input} value={date}
            onChange={(e) => setDate(e.target.value)} /></label>
        <label className={s.field}><span>Name</span>
          <input className={s.input} value={name}
            onChange={(e) => setName(e.target.value)} /></label>
        <label className={s.field}><span>Where you read it</span>
          <input className={s.input} value={source}
            onChange={(e) => setSource(e.target.value)} /></label>
        <button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={add}>Add date</button>
      </div>
    </section>
  );
}

function Ramadan() {
  const c = useOps();
  const act = useShiftsAct();
  const cur = c.s.shifts.ramadan;
  const [from, setFrom] = useState(cur?.from ?? "");
  const [to, setTo] = useState(cur?.to ?? "");
  const save = (v: { from: string; to: string } | null): void =>
    act([{ k: "set", f: "ramadan", v }], audit("time.ramadan-set",
      v === null ? "{who} cleared the Ramadan dates." : "{who} entered " +
        `the Ramadan dates: ${v.from} to ${v.to}.`, "setting", "ramadan",
    "Ramadan dates"), v === null ? "Ramadan dates cleared."
      : "Ramadan dates entered.");
  const cut = c.d.intelOps.ramadanCut(from === "" ? c.asOf : from);
  return (
    <section className={s.section} aria-labelledby="set-ram">
      <h2 className={s.h2} id="set-ram">Ramadan dates</h2>
      <p className={s.muted}>The same record Shifts keeps: enter the dates
        the company follows once. The working day is cut by
        {` ${String(cut / 60)} hours`}, as the rule pack reads it
        (Cabinet Resolution 1/2022, Art 15(2)).
        {cur === null ? " No dates entered." : ` Entered: ${cur.from} to ` +
          `${cur.to}.`}</p>
      <div className={s.row}>
        <label className={s.field}><span>From</span>
          <input type="date" className={s.input} value={from}
            onChange={(e) => setFrom(e.target.value)} /></label>
        <label className={s.field}><span>To</span>
          <input type="date" className={s.input} value={to}
            onChange={(e) => setTo(e.target.value)} /></label>
        <button type="button" className={`${b.btn} ${b.secondary}`}
          disabled={from === "" || to === "" || to < from}
          onClick={() => save({ from, to })}>Save dates</button>
        <button type="button" className={`${b.btn} ${b.quiet}`}
          disabled={cur === null} onClick={() => save(null)}>Clear</button>
      </div>
    </section>
  );
}

function Prayer() {
  const c = useOps();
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
      <h2 className={s.h2} id="set-pray">Friday prayer window</h2>
      <p className={s.muted}>The company's own setting, in local time. It is
        not shown as an official time: enter what your company follows.</p>
      <label className={s.check}>
        <input type="checkbox" checked={p.on}
          onChange={(e) => put({ ...p, on: e.target.checked },
            e.target.checked ? "Friday prayer check on."
              : "Friday prayer check off.")} />
        Warn when a Friday item overlaps the window
      </label>
      <div className={s.row}>
        <label className={s.field}><span>Window starts</span>
          <input type="time" className={s.input} value={p.start}
            onChange={(e) => put({ ...p, start: e.target.value },
              "Window start saved.")} /></label>
        <label className={s.field}><span>Window ends</span>
          <input type="time" className={s.input} value={p.end}
            onChange={(e) => put({ ...p, end: e.target.value },
              "Window end saved.")} /></label>
      </div>
    </section>
  );
}

function Limits() {
  const c = useOps();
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
      <h2 className={s.h2} id="set-lim">Limits and thresholds</h2>
      <div className={s.row}>
        <label className={s.field}><span>Reorder kit this many days before
          it expires</span>
          <input type="number" min={1} className={s.input}
            value={set.reorderDays} onChange={(e) => put({ reorderDays:
              num(e.target.value, 1) }, "Reorder days saved.")} /></label>
        <label className={s.field}><span>Role review: at least this many
          items</span>
          <input type="number" min={1} className={s.input}
            value={set.creep.minItems} onChange={(e) => put({ creep: {
              ...set.creep, minItems: num(e.target.value, 1) } },
            "Role review threshold saved.")} /></label>
        <label className={s.field}><span>Role review: share of work outside
          the profile (percent)</span>
          <input type="number" min={1} max={100} className={s.input}
            value={set.creep.sharePct} onChange={(e) => put({ creep: {
              ...set.creep, sharePct: Math.min(100, num(e.target.value,
                1)) } }, "Role review share saved.")} /></label>
        <label className={s.field}><span>Contractor tenure that counts as
          long (months)</span>
          <input type="number" min={1} className={s.input}
            value={set.tenureMonths} onChange={(e) => put({ tenureMonths:
              num(e.target.value, 1) }, "Tenure threshold saved.")} /></label>
      </div>
      <h3 className={s.groupTitle}>Municipal limit on people per room</h3>
      <p className={s.muted}>Enter the number your municipality sets and
        where you read it. With none entered, housing shows no warning.</p>
      <div className={s.row}>
        <label className={s.field}><span>People per room, at most</span>
          <input type="number" min={1} className={s.input} value={perRoom}
            onChange={(e) => setPerRoom(e.target.value)} /></label>
        <label className={s.field}><span>Where you read it</span>
          <input className={s.input} value={source}
            onChange={(e) => setSource(e.target.value)} /></label>
        <button type="button" className={`${b.btn} ${b.secondary}`}
          disabled={Number(perRoom) < 1 || source.trim() === ""}
          onClick={() => put({ municipal: { perRoom: Number(perRoom),
            source: source.trim() } }, "Municipal limit saved.")}>
          Save limit</button>
        <button type="button" className={`${b.btn} ${b.quiet}`}
          disabled={set.municipal === null}
          onClick={() => { setPerRoom(""); setSource("");
            put({ municipal: null }, "Municipal limit cleared."); }}>
          Clear</button>
      </div>
    </section>
  );
}

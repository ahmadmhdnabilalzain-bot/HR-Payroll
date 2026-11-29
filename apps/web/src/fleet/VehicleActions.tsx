import { fils, type Fils } from "@payroll/engine";
import { useState } from "react";
import type { Checklist, CostKind, PermittedUse }
  from "../demo/data/fleet-types";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { parseAmountInput } from "../i18n/amount-input";
import b from "../ui/button.module.css";
import { Money } from "../ui/Money";
import { StatusPill } from "../ui/templates";
import t from "../ui/templates/templates.module.css";
import { useFleetActions, useWorld } from "./actions";
import { blankSheet, ChecklistForm, ChecklistView } from "./Checklist";
import { carCosts } from "./costs";
import { historyOfCar, vehicleById } from "./model";
import { dayWord, kmText, momentWord } from "./words";
import s from "../asks/asks.module.css";

const amountOf = (text: string): Fils | null => {
  try { return parseAmountInput(text); } catch { return null; }
};

/** The car's facts, who held it, and the steps the viewer may take. */
export function VehicleActions(p: { id: string }) {
  const { data, state } = useDemo();
  const w = useWorld();
  const v = vehicleById(w, p.id);
  if (v === null) return null;
  const office = state.role === "hr" || state.role === "gm";
  const name = (id: string): string => data.people.person(id)?.name.en ?? id;
  const dept = data.people.departments().find((x) =>
    x.id === v.departmentId)?.name.en ?? v.departmentId;
  const sv = data.fleet.serviceDue(v);
  const h = v.holder;
  const hist = historyOfCar(w, v.id);
  const cost = carCosts(data, w).find((x) => x.vehicleId === v.id);
  return (
    <div className={s.form}>
      <dl className={s.facts}>
        <div className={s.factRow}><dt>Car</dt><dd>{v.year} {v.colour}{" "}
          {data.fleet.vehicleName(v)}, VIN {v.vin}</dd></div>
        <div className={s.factRow}><dt>Plate</dt>
          <dd>{data.fleet.plateText(v.plate)}</dd></div>
        <div className={s.factRow}><dt>Status</dt><dd><StatusPill tone={
          v.status === "in-service" ? "ok" : v.status === "workshop"
            ? "warn" : "done"}>{data.fleet.statusText[v.status]}</StatusPill>
          {" "}since {dayWord(v.statusSince)}</dd></div>
        <div className={s.factRow}><dt>Held by</dt><dd>{h === null
          ? "Nobody" : `${name(h.employeeId)} since ${momentWord(h.from)}, ${
            data.fleet.useText[h.use].toLowerCase()}`}</dd></div>
        <div className={s.factRow}><dt>Ownership</dt><dd>{v.ownership.kind
          === "company" ? "Owned by the company" : `Leased from ${
          v.ownership.lessor} until ${dayWord(v.ownership.termEndsOn)}`}
          {office && v.ownership.kind === "leased" && (
            <> · rent <Money value={v.ownership.monthly} size="sm" /> a
              month</>)}</dd></div>
        <div className={s.factRow}><dt>Registration (Mulkiya)</dt>
          <dd>Ends {dayWord(v.registrationEndsOn)}</dd></div>
        <div className={s.factRow}><dt>Insurance</dt>
          <dd>{v.insurer}, ends {dayWord(v.insuranceEndsOn)}</dd></div>
        <div className={s.factRow}><dt>Service</dt><dd>Last {dayWord(
          v.lastServiceOn)} at {kmText(v.lastServiceKm)}; next by {dayWord(
          sv.dueOn)} or {kmText(sv.dueKm)}</dd></div>
        <div className={s.factRow}><dt>Odometer</dt><dd>{kmText(
          v.odometerKm)} on {dayWord(v.odometerOn)}</dd></div>
        <div className={s.factRow}><dt>Fuel card</dt><dd>{v.fuelCard}</dd>
        </div>
        <div className={s.factRow}><dt>Cost centre</dt><dd>{dept}</dd></div>
        {office && cost !== undefined && (
          <div className={s.factRow}><dt>Cost so far</dt>
            <dd><Money value={cost.total} size="sm" /> (fuel, service,
              tolls, parking and fines the company pays; lease rent is
              not in it)</dd></div>)}
      </dl>
      {state.role === "hr" && <Steps id={v.id} />}
      {h !== null && !office && h.employeeId === personFor(data,
        state.role) && <HandIn id={v.id} />}
      <h2 className={s.sectionTitle}>Who held it</h2>
      <table className={s.table}>
        <thead><tr><th>Person</th><th>From</th><th>To</th><th>Use</th></tr>
        </thead>
        <tbody>
          {hist.filter((a) => office || h?.id === a.id).map((a) => (
            <tr key={a.id}><td>{name(a.employeeId)}</td>
              <td>{momentWord(a.from)}</td>
              <td>{a.to === null ? "Now" : momentWord(a.to)}</td>
              <td>{data.fleet.useText[a.use]}</td></tr>))}
        </tbody>
      </table>
      {(office ? hist : hist.filter((a) => h?.id === a.id)).slice(0, 2)
        .map((a) => (
          <div key={a.id} className={s.split}>
            <ChecklistView c={a.handover} title={`Handover to ${name(
              a.employeeId)}`} />
            {a.returned !== null && (
              <ChecklistView c={a.returned} title="Return" />)}
          </div>))}
    </div>
  );
}

/** The employee hands the car in with the return checklist. */
function HandIn(p: { id: string }) {
  const act = useFleetActions();
  const [sheet, setSheet] = useState<Checklist>(blankSheet());
  const bad = sheet.condition === "damage" && sheet.note.trim() === "";
  return (
    <div className={s.form}>
      <ChecklistForm title="Hand the car in" value={sheet}
        onChange={setSheet} />
      {bad && <p className={s.warn}>Say what the damage is.</p>}
      <div className={s.actions}>
        <button type="button" className={`${b.btn} ${b.secondary}`}
          disabled={bad} onClick={() => act.log({ kind: "return",
            vehicleId: p.id, at: act.clock(), sheet },
          "Car handed in. HR has the checklist.")}>Hand the car in</button>
      </div>
    </div>
  );
}

/** HR's steps on a car: give, take back, status, readings, costs. */
function Steps(p: { id: string }) {
  const { data } = useDemo();
  const act = useFleetActions();
  const w = useWorld();
  const v = vehicleById(w, p.id)!;
  const [who, setWho] = useState("");
  const [use, setUse] = useState<PermittedUse>("business");
  const [hand, setHand] = useState<Checklist>(blankSheet());
  const [back, setBack] = useState<Checklist>(blankSheet());
  const [km, setKm] = useState("");
  const [svcKm, setSvcKm] = useState("");
  const [svcAmt, setSvcAmt] = useState("");
  const [costKind, setCostKind] = useState<CostKind>("fuel");
  const [costAmt, setCostAmt] = useState("");
  const [note, setNote] = useState("");
  const free = v.holder === null;
  const refusal = who === "" ? null : data.fleet.assignRefusal({
    status: v.status, holder: v.holder, licence: data.fleet.licenceOf(who),
    personCar: data.fleet.carOf(w.assignments, who), on: act.asOf });
  const staff = data.people.people().filter((x) => x.id !== "");
  const bad = back.condition === "damage" && back.note.trim() === "";
  const odo = Number(km);
  const sk = Number(svcKm === "" ? v.odometerKm : svcKm);
  const sa = amountOf(svcAmt === "" ? "0" : svcAmt);
  const ca = amountOf(costAmt);
  return (
    <div className={s.form}>
      {v.status === "in-service" && free && (
        <div className={s.form}>
          <h2 className={s.sectionTitle}>Give the car to someone</h2>
          <label className={t.field}>Person
            <select value={who} onChange={(e) => setWho(e.target.value)}>
              <option value="">Pick a person</option>
              {staff.map((x) => {
                const r = data.fleet.assignRefusal({ status: v.status,
                  holder: null, licence: data.fleet.licenceOf(x.id),
                  personCar: data.fleet.carOf(w.assignments, x.id),
                  on: act.asOf });
                return <option key={x.id} value={x.id}>{x.name.en}{
                  r === null ? "" : ` (${data.fleet.refusalText[r]
                    .replace(/\.$/, "").toLowerCase()})`}</option>;
              })}
            </select></label>
          {refusal !== null && (
            <p className={s.warn}>{data.fleet.refusalText[refusal]} The car
              cannot be given to them.</p>)}
          {who !== "" && refusal === null && (
            <p className={s.muted}>Driving licence checked: valid until {
              dayWord(data.fleet.licenceOf(who)!.expiresOn)}.</p>)}
          <label className={t.field}>Permitted use
            <select value={use} onChange={(e) => setUse(
              e.target.value as PermittedUse)}>
              {(Object.keys(data.fleet.useText) as PermittedUse[]).map((k) =>
                <option key={k} value={k}>{data.fleet.useText[k]}</option>)}
            </select></label>
          <ChecklistForm title="Handover checklist" value={hand}
            onChange={setHand} />
          <div className={s.actions}>
            <button type="button" className={`${b.btn} ${b.primary}`}
              disabled={who === "" || refusal !== null}
              onClick={() => {
                act.log({ kind: "assign", vehicleId: v.id,
                  employeeId: who, at: act.clock(), use, sheet: hand },
                "Car given. The handover checklist is saved.");
                setWho("");
                setHand(blankSheet());
              }}>Give the car</button>
          </div>
        </div>)}
      {!free && (
        <div className={s.form}>
          <h2 className={s.sectionTitle}>Take the car back</h2>
          <ChecklistForm title="Return checklist" value={back}
            onChange={setBack} />
          {bad && <p className={s.warn}>Say what the damage is.</p>}
          <div className={s.actions}>
            <button type="button" className={`${b.btn} ${b.primary}`}
              disabled={bad} onClick={() => {
                act.log({ kind: "return", vehicleId: v.id,
                  at: act.clock(), sheet: back },
                "Car taken back. The return checklist is saved.");
                setBack(blankSheet());
              }}>Take the car back</button>
          </div>
        </div>)}
      <h2 className={s.sectionTitle}>Status and readings</h2>
      <div className={s.actions}>
        {free && v.status === "in-service" && (
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={() => act.log({ kind: "status", vehicleId: v.id,
              status: "workshop" }, "Sent to the workshop.")}>
            Send to the workshop</button>)}
        {v.status === "workshop" && (
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={() => act.log({ kind: "status", vehicleId: v.id,
              status: "in-service" }, "Back in service.")}>
            Back in service</button>)}
        {free && v.status !== "disposed" && (
          <button type="button" className={`${b.btn} ${b.quiet}`}
            onClick={() => act.log({ kind: "status", vehicleId: v.id,
              status: "disposed" }, "Car marked as disposed.")}>
            Mark as disposed</button>)}
      </div>
      {v.status !== "disposed" && (
        <>
          <div className={s.actions}>
            <label className={t.field}>Odometer (km)
              <input type="number" inputMode="numeric" value={km}
                onChange={(e) => setKm(e.target.value)} /></label>
            <button type="button" className={`${b.btn} ${b.secondary}`}
              disabled={!(odo >= v.odometerKm)} onClick={() => {
                act.log({ kind: "odometer", vehicleId: v.id, km: odo },
                  "Reading saved.");
                setKm("");
              }}>Save the reading</button>
          </div>
          <div className={s.actions}>
            <label className={t.field}>Service at (km)
              <input type="number" inputMode="numeric" value={svcKm}
                placeholder={String(v.odometerKm)} onChange={(e) =>
                  setSvcKm(e.target.value)} /></label>
            <label className={t.field}>Cost (AED)
              <input type="text" inputMode="decimal" value={svcAmt}
                onChange={(e) => setSvcAmt(e.target.value)} /></label>
            <button type="button" className={`${b.btn} ${b.secondary}`}
              disabled={sa === null || !(sk >= v.odometerKm)}
              onClick={() => {
                act.log({ kind: "service", vehicleId: v.id, km: sk,
                  amount: sa!, note: "Service recorded" },
                "Service recorded. The next one is worked out.");
                setSvcKm("");
                setSvcAmt("");
              }}>Record the service</button>
          </div>
          <div className={s.actions}>
            <label className={t.field}>Cost line
              <select value={costKind} onChange={(e) => setCostKind(
                e.target.value as CostKind)}>
                {(Object.keys(data.fleet.costKindText) as CostKind[]).map(
                  (k) => <option key={k} value={k}>
                    {data.fleet.costKindText[k]}</option>)}
              </select></label>
            <label className={t.field}>Amount (AED)
              <input type="text" inputMode="decimal" value={costAmt}
                onChange={(e) => setCostAmt(e.target.value)} /></label>
            <label className={t.field}>Note
              <input type="text" value={note} onChange={(e) =>
                setNote(e.target.value)} /></label>
            <button type="button" className={`${b.btn} ${b.secondary}`}
              disabled={ca === null || ca === fils(0n)} onClick={() => {
                act.log({ kind: "cost", vehicleId: v.id, cost: costKind,
                  amount: ca!, note: note.trim() }, "Cost line added.");
                setCostAmt("");
                setNote("");
              }}>Add the cost</button>
          </div>
        </>)}
    </div>
  );
}

import { fils, type Fils } from "@payroll/engine";
import { useState } from "react";
import type { Checklist, CostKind, PermittedUse }
  from "../demo/data/fleet-types";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { parseAmountInput } from "../i18n/amount-input";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { Money } from "../ui/Money";
import { StatusChip } from "../ui/kit";
import t from "../ui/templates/templates.module.css";
import { useFleetActions, useWorld } from "./actions";
import { blankSheet, ChecklistForm, ChecklistView } from "./Checklist";
import { carCosts } from "./costs";
import { historyOfCar, vehicleById } from "./model";
import { Slot, SLOT } from "./Slot";
import { dayWord, KIT, kmText, momentWord } from "./words";
import s from "./Fleet.module.css";

const amountOf = (text: string): Fils | null => {
  try { return parseAmountInput(text); } catch { return null; }
};

/** The car's facts, who held it, and the steps the viewer may take. */
export function VehicleActions(p: { id: string }) {
  const { data, state } = useDemo();
  const { t: tr } = useLocale();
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
        <div className={s.factRow}><dt>{tr("swFleetIt.vaCar")}</dt>
          <dd>{tr("swFleetIt.vaCarLine", {
          year: v.year, colour: v.colour, name: data.fleet.vehicleName(v),
          vin: v.vin })}</dd></div>
        <div className={s.factRow}><dt>{tr("swFleetIt.vaPlate")}</dt>
          <dd>{data.fleet.plateText(v.plate)}</dd></div>
        <div className={s.factRow}><dt>{tr("swFleetIt.vaStatus")}</dt>
          <dd><StatusChip tone={KIT[
          v.status === "in-service" ? "ok" : v.status === "workshop"
            ? "warn" : "done"]}>{data.fleet.statusText[v.status]}
          </StatusChip>
          {" "}{tr("swFleetIt.vaSince", {
            date: dayWord(v.statusSince) })}</dd></div>
        <div className={s.factRow}><dt>{tr("swFleetIt.vaHeldBy")}</dt>
          <dd>{h === null
          ? tr("swFleetIt.flNobody") : tr("swFleetIt.vaHeldLine", {
            name: name(h.employeeId), when: momentWord(h.from),
            use: data.fleet.useText[h.use].toLowerCase() })}</dd></div>
        <div className={s.factRow}><dt>{tr("swFleetIt.vaOwnership")}</dt>
          <dd>{v.ownership.kind
          === "company" ? tr("swFleetIt.vaOwned") : tr(
            "swFleetIt.vaLeased", { lessor: v.ownership.lessor,
              date: dayWord(v.ownership.termEndsOn) })}
          {office && v.ownership.kind === "leased" && (
            <Slot text={tr("swFleetIt.vaRent", { amount: SLOT })}
              el={<Money value={v.ownership.monthly} size="sm" />} />)}
        </dd></div>
        <div className={s.factRow}><dt>{tr("swFleetIt.vaRegistration")}</dt>
          <dd>{tr("swFleetIt.vaEnds", {
            date: dayWord(v.registrationEndsOn) })}</dd></div>
        <div className={s.factRow}><dt>{tr("swFleetIt.vaInsurance")}</dt>
          <dd>{tr("swFleetIt.vaInsEnds", { insurer: v.insurer,
            date: dayWord(v.insuranceEndsOn) })}</dd></div>
        <div className={s.factRow}><dt>{tr("swFleetIt.vaService")}</dt><dd>{tr(
          "swFleetIt.vaServiceLine", { last: dayWord(v.lastServiceOn),
            lastKm: kmText(v.lastServiceKm), next: dayWord(sv.dueOn),
            nextKm: kmText(sv.dueKm) })}</dd></div>
        <div className={s.factRow}><dt>{tr("swFleetIt.vaOdometer")}</dt><dd>{tr(
          "swFleetIt.vaOdoLine", { km: kmText(v.odometerKm),
            date: dayWord(v.odometerOn) })}</dd></div>
        <div className={s.factRow}><dt>{tr("swFleetIt.vaFuelCard")}</dt>
          <dd>{v.fuelCard}</dd>
        </div>
        <div className={s.factRow}><dt>{tr("swFleetIt.vaCostCentre")}</dt>
          <dd>{dept}</dd></div>
        {office && cost !== undefined && (
          <div className={s.factRow}><dt>{tr("swFleetIt.vaCostSoFar")}</dt>
            <dd><Slot text={tr("swFleetIt.vaCostLine", { amount: SLOT })}
              el={<Money value={cost.total} size="sm" />} /></dd></div>)}
      </dl>
      {state.role === "hr" && <Steps id={v.id} />}
      {h !== null && !office && h.employeeId === personFor(data,
        state.role) && <HandIn id={v.id} />}
      <h2 className={s.sectionTitle}>{tr("swFleetIt.vaWhoHeldH")}</h2>
      <div className={s.scroll}><table className={s.table}>
        <thead><tr><th>{tr("swFleetIt.vaColPerson")}</th>
          <th>{tr("swFleetIt.vaColFrom")}</th>
          <th>{tr("swFleetIt.vaColTo")}</th>
          <th>{tr("swFleetIt.vaColUse")}</th></tr></thead>
        <tbody>
          {hist.filter((a) => office || h?.id === a.id).map((a) => (
            <tr key={a.id}><td>{name(a.employeeId)}</td>
              <td>{momentWord(a.from)}</td>
              <td>{a.to === null ? tr("swFleetIt.vaNow")
                : momentWord(a.to)}</td>
              <td>{data.fleet.useText[a.use]}</td></tr>))}
        </tbody>
      </table></div>
      {(office ? hist : hist.filter((a) => h?.id === a.id)).slice(0, 2)
        .map((a) => (
          <div key={a.id} className={s.split}>
            <ChecklistView c={a.handover} title={tr(
              "swFleetIt.vaHandoverTo", { name: name(a.employeeId) })} />
            {a.returned !== null && (
              <ChecklistView c={a.returned}
                title={tr("swFleetIt.vaReturn")} />)}
          </div>))}
    </div>
  );
}

/** The employee hands the car in with the return checklist. */
function HandIn(p: { id: string }) {
  const { t: tr } = useLocale();
  const act = useFleetActions();
  const [sheet, setSheet] = useState<Checklist>(blankSheet());
  const bad = sheet.condition === "damage" && sheet.note.trim() === "";
  return (
    <div className={s.form}>
      <ChecklistForm title={tr("swFleetIt.vaHandIn")} value={sheet}
        onChange={setSheet} />
      {bad && <p className={s.warn}>{tr("swFleetIt.vaSayDamage")}</p>}
      <div className={s.actions}>
        <button type="button" className={`${b.btn} ${b.secondary}`}
          disabled={bad} onClick={() => act.log({ kind: "return",
            vehicleId: p.id, at: act.clock(), sheet },
          tr("swFleetIt.vaHandedToast"))}>
          {tr("swFleetIt.vaHandIn")}</button>
      </div>
    </div>
  );
}

/** HR's steps on a car: give, take back, status, readings, costs. */
function Steps(p: { id: string }) {
  const { data } = useDemo();
  const { t: tr } = useLocale();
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
          <h2 className={s.sectionTitle}>{tr("swFleetIt.vaGiveH")}</h2>
          <label className={t.field}>{tr("swFleetIt.vaColPerson")}
            <select value={who} onChange={(e) => setWho(e.target.value)}>
              <option value="">{tr("swFleetIt.vaPickPerson")}</option>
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
            <p className={s.warn}>{data.fleet.refusalText[refusal]}{" "}
              {tr("swFleetIt.vaCannotGive")}</p>)}
          {who !== "" && refusal === null && (
            <p className={s.muted}>{tr("swFleetIt.vaLicenceOk", { date:
              dayWord(data.fleet.licenceOf(who)!.expiresOn) })}</p>)}
          <label className={t.field}>{tr("swFleetIt.vaPermittedUse")}
            <select value={use} onChange={(e) => setUse(
              e.target.value as PermittedUse)}>
              {(Object.keys(data.fleet.useText) as PermittedUse[]).map((k) =>
                <option key={k} value={k}>{data.fleet.useText[k]}</option>)}
            </select></label>
          <ChecklistForm title={tr("swFleetIt.vaHandoverList")} value={hand}
            onChange={setHand} />
          <div className={s.actions}>
            <button type="button" className={`${b.btn} ${b.primary}`}
              disabled={who === "" || refusal !== null}
              onClick={() => {
                act.log({ kind: "assign", vehicleId: v.id,
                  employeeId: who, at: act.clock(), use, sheet: hand },
                tr("swFleetIt.vaGivenToast"));
                setWho("");
                setHand(blankSheet());
              }}>{tr("swFleetIt.vaGive")}</button>
          </div>
        </div>)}
      {!free && (
        <div className={s.form}>
          <h2 className={s.sectionTitle}>{tr("swFleetIt.vaTakeBack")}</h2>
          <ChecklistForm title={tr("swFleetIt.vaReturnList")} value={back}
            onChange={setBack} />
          {bad && <p className={s.warn}>{tr("swFleetIt.vaSayDamage")}</p>}
          <div className={s.actions}>
            <button type="button" className={`${b.btn} ${b.primary}`}
              disabled={bad} onClick={() => {
                act.log({ kind: "return", vehicleId: v.id,
                  at: act.clock(), sheet: back },
                tr("swFleetIt.vaBackToast"));
                setBack(blankSheet());
              }}>{tr("swFleetIt.vaTakeBack")}</button>
          </div>
        </div>)}
      <h2 className={s.sectionTitle}>{tr("swFleetIt.vaStatusH")}</h2>
      <div className={s.actions}>
        {free && v.status === "in-service" && (
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={() => act.log({ kind: "status", vehicleId: v.id,
              status: "workshop" }, tr("swFleetIt.vaShopToast"))}>
            {tr("swFleetIt.vaToShop")}</button>)}
        {v.status === "workshop" && (
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={() => act.log({ kind: "status", vehicleId: v.id,
              status: "in-service" }, tr("swFleetIt.vaServiceToast"))}>
            {tr("swFleetIt.vaBackInService")}</button>)}
        {free && v.status !== "disposed" && (
          <button type="button" className={`${b.btn} ${b.quiet}`}
            onClick={() => act.log({ kind: "status", vehicleId: v.id,
              status: "disposed" }, tr("swFleetIt.vaDisposedToast"))}>
            {tr("swFleetIt.vaDispose")}</button>)}
      </div>
      {v.status !== "disposed" && (
        <>
          <div className={s.actions}>
            <label className={t.field}>{tr("swFleetIt.vaOdometerKm")}
              <input type="number" inputMode="numeric" value={km}
                onChange={(e) => setKm(e.target.value)} /></label>
            <button type="button" className={`${b.btn} ${b.secondary}`}
              disabled={!(odo >= v.odometerKm)} onClick={() => {
                act.log({ kind: "odometer", vehicleId: v.id, km: odo },
                  tr("swFleetIt.vaReadingToast"));
                setKm("");
              }}>{tr("swFleetIt.vaSaveReading")}</button>
          </div>
          <div className={s.actions}>
            <label className={t.field}>{tr("swFleetIt.vaServiceAt")}
              <input type="number" inputMode="numeric" value={svcKm}
                placeholder={String(v.odometerKm)} onChange={(e) =>
                  setSvcKm(e.target.value)} /></label>
            <label className={t.field}>{tr("swFleetIt.vaCostAed")}
              <input type="text" inputMode="decimal" value={svcAmt}
                onChange={(e) => setSvcAmt(e.target.value)} /></label>
            <button type="button" className={`${b.btn} ${b.secondary}`}
              disabled={sa === null || !(sk >= v.odometerKm)}
              onClick={() => {
                act.log({ kind: "service", vehicleId: v.id, km: sk,
                  amount: sa!, note: "Service recorded" },
                tr("swFleetIt.vaServiceRecToast"));
                setSvcKm("");
                setSvcAmt("");
              }}>{tr("swFleetIt.vaRecordService")}</button>
          </div>
          <div className={s.actions}>
            <label className={t.field}>{tr("swFleetIt.vaCostLineLabel")}
              <select value={costKind} onChange={(e) => setCostKind(
                e.target.value as CostKind)}>
                {(Object.keys(data.fleet.costKindText) as CostKind[]).map(
                  (k) => <option key={k} value={k}>
                    {data.fleet.costKindText[k]}</option>)}
              </select></label>
            <label className={t.field}>{tr("swFleetIt.vaAmountAed")}
              <input type="text" inputMode="decimal" value={costAmt}
                onChange={(e) => setCostAmt(e.target.value)} /></label>
            <label className={t.field}>{tr("swFleetIt.vaNote")}
              <input type="text" value={note} onChange={(e) =>
                setNote(e.target.value)} /></label>
            <button type="button" className={`${b.btn} ${b.secondary}`}
              disabled={ca === null || ca === fils(0n)} onClick={() => {
                act.log({ kind: "cost", vehicleId: v.id, cost: costKind,
                  amount: ca!, note: note.trim() },
                tr("swFleetIt.vaCostToast"));
                setCostAmt("");
                setNote("");
              }}>{tr("swFleetIt.vaAddCost")}</button>
          </div>
        </>)}
    </div>
  );
}

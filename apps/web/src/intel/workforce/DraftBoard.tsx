import { fils } from "@payroll/engine";
import { useMemo, useState } from "react";
import type { Draft } from "../../demo/intel-state";
import b from "../../ui/button.module.css";
import { DownloadDoc } from "../../ui/DownloadDoc";
import { Money } from "../../ui/Money";
import { mergeDoc } from "./docs";
import { bpsText, isNeeds } from "./emirati";
import { Strip } from "./parts";
import { analyse, type MergeOut } from "./merge";
import { useIntel } from "./useIntel";
import s from "./intel.module.css";

export type BoardMode = "edit" | "read" | "totals";

/**
 * One draft structure. "edit" (HR): drag a person to a unit or use the
 * Move to menu, merge units, mark a post redundant, set a reporting
 * line. "read" (General manager): the same figures, no controls.
 * "totals" (the chairman): units and totals only, no person on screen.
 */
export function DraftBoard(p: { draft: Draft; mode: BoardMode }) {
  const { seed, settings, ctx, run, asOf } = useIntel();
  const d = p.draft;
  const edit = p.mode === "edit";
  const [drag, setDrag] = useState<string | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const [unitName, setUnitName] = useState("");
  const out: MergeOut = useMemo(() => analyse(seed, d, settings, ctx),
    [seed, d, settings, ctx]);
  const byId = new Map(seed.people.map((x) => [x.id, x]));
  const unitName_ = (id: string): string =>
    d.units.find((u) => u.id === id)?.name ?? id;
  const move = (personId: string, unitId: string): void => {
    if (d.assign[personId] === unitId) return;
    run({ op: "move", draftId: d.id, personId, unitId },
      "Moved in the draft.", { op: "move", draftId: d.id, personId,
        unitId: d.assign[personId]! });
  };
  const em = out.emirati;
  return (
    <div className={s.section}>
      <Strip items={[["Marked redundant", out.redundant],
        ["Duplicate roles", out.duplicates.length],
        ["Reporting-line conflicts", out.conflicts.length],
        ["One-off cost", <Money key="o" value={out.oneOff} size="md" />],
        ["Monthly pay bill change", <Money key="m"
          value={fils(out.monthlyAfter - out.monthlyBefore)} size="md"
          signed />]]} />
      {!isNeeds(em) && (
        <div className={s.card}>
          <h2 className={s.h2}>Emiratisation effect</h2>
          <p>Share {bpsText(em.before.shareBps)} now, {bpsText(
            em.after.shareBps)} in this draft. Gap in posts {em.before.gap}{" "}
            now, {em.after.gap} in this draft.</p>
          {em.warnings.map((w) => <p key={w} className={s.warn}
            role="alert">{w}</p>)}
        </div>)}
      {edit && (
        <form className={s.row} onSubmit={(e) => {
          e.preventDefault();
          if (unitName.trim() === "") return;
          run({ op: "add-unit", draftId: d.id, name: unitName },
            "Unit added to the draft.");
          setUnitName("");
        }}>
          <input className={s.input} aria-label="Name of a new unit"
            placeholder="A new unit" value={unitName}
            onChange={(e) => setUnitName(e.target.value)} />
          <button type="submit" className={`${b.btn} ${b.secondary}`}
            disabled={unitName.trim() === ""}>Add unit</button>
        </form>)}
      {p.mode === "totals" ? (
        <div className={s.tableWrap}>
          <table className={s.table}>
            <caption className="visually-hidden">Units</caption>
            <thead><tr><th scope="col">Unit</th>
              <th scope="col" className={s.num}>People staying</th>
              <th scope="col" className={s.num}>Marked redundant</th>
              <th scope="col" className={s.num}>Monthly pay bill</th>
              <th scope="col" className={s.num}>One-off cost</th></tr>
            </thead>
            <tbody>
              {out.units.map((u) => (
                <tr key={u.unitId}><td>{u.name}</td>
                  <td className={s.num}>{u.headcount}</td>
                  <td className={s.num}>{u.redundant}</td>
                  <td className={s.num}><Money value={u.monthlyBill}
                    size="sm" /></td>
                  <td className={s.num}><Money value={u.oneOff}
                    size="sm" /></td></tr>))}
            </tbody>
          </table>
        </div>) : (
        <div className={s.board}>
          {d.units.map((u) => {
            const here = seed.people.filter((x) => d.assign[x.id] === u.id);
            const row = out.units.find((x) => x.unitId === u.id)!;
            return (
              <section key={u.id} className={s.unit}
                aria-label={`Unit ${u.name}`}
                data-over={over === u.id}
                onDragOver={edit ? (e) => { e.preventDefault();
                  setOver(u.id); } : undefined}
                onDragLeave={edit ? () => setOver(null) : undefined}
                onDrop={edit ? (e) => { e.preventDefault(); setOver(null);
                  const id = e.dataTransfer.getData("text/plain") ||
                    drag;
                  if (id !== null && id !== "") move(id, u.id);
                  setDrag(null); } : undefined}>
                <div className={s.unitHead}><span>{u.name}</span>
                  <span>{row.headcount}</span></div>
                {edit && d.units.length > 1 && (
                  <select className={s.select} aria-label={
                    `Merge ${u.name} into`} value=""
                  onChange={(e) => e.target.value !== "" && run({
                    op: "merge", draftId: d.id, from: u.id,
                    into: e.target.value },
                  "Units merged in the draft.")}>
                    <option value="">Merge this unit into...</option>
                    {d.units.filter((x) => x.id !== u.id).map((x) =>
                      <option key={x.id} value={x.id}>{x.name}</option>)}
                  </select>)}
                {here.map((x) => {
                  const red = d.redundant.includes(x.id);
                  const mgr = d.managers[x.id] ?? null;
                  return (
                    <div key={x.id} className={s.person}
                      data-redundant={red} data-dragging={drag === x.id}
                      draggable={edit}
                      onDragStart={edit ? (e) => {
                        e.dataTransfer.setData("text/plain", x.id);
                        setDrag(x.id); } : undefined}
                      onDragEnd={() => setDrag(null)}>
                      <span><strong>{x.name}</strong>, {x.gradeCode}</span>
                      <span className={s.muted}>{x.jobTitle}
                        {mgr !== null && byId.get(mgr) !== undefined &&
                          `, reports to ${byId.get(mgr)!.name}`}</span>
                      {edit && (
                        <span className={s.personRow}>
                          <select className={s.select} value=""
                            aria-label={`Move ${x.name} to`}
                            onChange={(e) => e.target.value !== "" &&
                              move(x.id, e.target.value)}>
                            <option value="">Move to...</option>
                            {d.units.filter((y) => y.id !== u.id).map((y) =>
                              <option key={y.id} value={y.id}>{y.name}
                              </option>)}
                          </select>
                          <select className={s.select} value={mgr ?? ""}
                            aria-label={`Reporting line of ${x.name}`}
                            onChange={(e) => run({ op: "manager",
                              draftId: d.id, personId: x.id,
                              managerId: e.target.value === "" ? null
                                : e.target.value },
                            "Reporting line set in the draft.", {
                              op: "manager", draftId: d.id, personId: x.id,
                              managerId: mgr })}>
                            <option value="">No manager</option>
                            {seed.people.filter((y) => y.id !== x.id &&
                              !d.redundant.includes(y.id)).map((y) =>
                              <option key={y.id} value={y.id}>{y.name}
                              </option>)}
                          </select>
                          <button type="button" className={`${b.btn} ${
                            b.secondary}`} aria-pressed={red}
                          onClick={() => run({ op: "redundant",
                            draftId: d.id, personId: x.id, on: !red },
                          red ? "Mark taken off." : "Marked redundant in " +
                            "the draft only.", { op: "redundant",
                            draftId: d.id, personId: x.id, on: red })}>
                            {red ? "Keep the post" : "Mark redundant"}
                          </button>
                        </span>)}
                    </div>);
                })}
              </section>);
          })}
        </div>)}
      {out.duplicates.length > 0 && (
        <div className={s.section}>
          <h2 className={s.h2}>Duplicate roles</h2>
          <ul className={s.list}>
            {out.duplicates.map((x) => (
              <li key={`${x.jobKey}${String(x.grade)}`} className={s.item}>
                <span>{x.title}, grade {x.grade}:{" "}
                  {x.kind === "across" ? "held in" : "now held twice in"}{" "}
                  {x.units.map((u) => `${u.name} (${String(u.count)})`)
                    .join(" and ")}</span>
                <span className={s.mark}>{x.kind === "across"
                  ? "Same role in two units" : "Doubled up"}</span>
              </li>))}
          </ul>
        </div>)}
      {out.conflicts.length > 0 && p.mode !== "totals" && (
        <div className={s.section}>
          <h2 className={s.h2}>Reporting-line and grade conflicts</h2>
          <ul className={s.list}>
            {out.conflicts.map((c) => (
              <li key={`${c.personId}${c.kind}`} className={s.item}>
                <span>{byId.get(c.personId)?.name}: {c.text} (
                  {byId.get(c.managerId)?.name})</span>
                <span className={s.mark}>{c.kind === "manager-grade"
                  ? "Grade" : "Reporting line"}</span>
              </li>))}
          </ul>
        </div>)}
      {p.mode !== "totals" && out.costs.length > 0 && (
        <div className={s.section}>
          <h2 className={s.h2}>Cost per redundancy</h2>
          <p className={s.muted}>End-of-service gratuity and unused leave
            from the engine, notice from the engine, pay in lieu of notice
            as our reading. No other severance is modelled.
            {out.authorised > 0 && ` ${String(out.authorised)} of these ` +
              "are authorised individuals: the CBUAE non-objection is " +
              "needed first."}</p>
          <div className={s.tableWrap}>
            <table className={s.table}>
              <caption className="visually-hidden">Redundancy costs
              </caption>
              <thead><tr><th scope="col">Person</th>
                <th scope="col">Unit</th>
                <th scope="col" className={s.num}>Notice days</th>
                <th scope="col" className={s.num}>Gratuity</th>
                <th scope="col" className={s.num}>Leave pay</th>
                <th scope="col" className={s.num}>Pay in lieu</th>
                <th scope="col" className={s.num}>Total</th></tr></thead>
              <tbody>
                {out.costs.map((c) => (
                  <tr key={c.personId}>
                    <td>{byId.get(c.personId)!.name}{c.reason !== null &&
                      <span className={s.muted}> {c.reason}</span>}
                    {byId.get(c.personId)!.uaeNational && <span
                      className={s.muted}> UAE national: pension rules,
                      not the Labour Law gratuity</span>}</td>
                    <td>{unitName_(c.unitId)}</td>
                    <td className={s.num}>{c.noticeDays ?? ""}</td>
                    {[c.gratuity, c.leavePay, c.payInLieu, c.total].map(
                      (v, i) => <td key={i} className={s.num}>{v === null
                        ? "" : <Money value={v} size="sm" />}</td>)}
                  </tr>))}
              </tbody>
            </table>
          </div>
        </div>)}
      <div className={s.row}>
        <DownloadDoc filename={`structure-${d.id}`}
          doc={() => mergeDoc(d, out, seed, asOf, p.mode !== "totals")} />
        {edit && (
          <button type="button" className={`${b.btn} ${b.secondary}`}
            aria-pressed={d.shared} onClick={() => run({ op: "share",
              draftId: d.id, on: !d.shared }, d.shared
              ? "Taken back from the General manager."
              : "Shared read-only with the General manager.", {
              op: "share", draftId: d.id, on: d.shared })}>
            {d.shared ? "Stop sharing with the General manager"
              : "Share read-only with the General manager"}</button>)}
      </div>
      <p className={s.muted}>Moved from the live structure: {out.moved}.
        This is a draft: the live organisation chart, contracts and pay
        are not touched.</p>
    </div>
  );
}

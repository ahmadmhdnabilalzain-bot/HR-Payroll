import { fils } from "@payroll/engine";
import { useMemo, useState } from "react";
import type { Draft } from "../../demo/intel-state";
import { useLocale } from "../../i18n/LocaleProvider";
import b from "../../ui/button.module.css";
import { DownloadDoc } from "../../ui/DownloadDoc";
import { Money } from "../../ui/Money";
import { mergeDoc } from "./docs";
import { bpsText, isNeeds } from "./emirati";
import { Strip } from "./parts";
import { analyse, type MergeOut } from "./merge";
import { useIntel } from "./useIntel";
import s from "./intel.module.css";
import { Card, SectionHeader, StatusChip } from "../../ui/kit";

export type BoardMode = "edit" | "read" | "totals";

/**
 * One draft structure. "edit" (HR): drag a person to a unit or use the
 * Move to menu, merge units, mark a post redundant, set a reporting
 * line. "read" (General manager): the same figures, no controls.
 * "totals" (the chairman): units and totals only, no person on screen.
 */
export function DraftBoard(p: { draft: Draft; mode: BoardMode }) {
  const { t } = useLocale();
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
      t("swIntelGov.dbMoved"), { op: "move", draftId: d.id, personId,
        unitId: d.assign[personId]! });
  };
  const em = out.emirati;
  return (
    <div className={s.section}>
      <Strip flat items={[[t("swIntelGov.dbMarked"), out.redundant],
        [t("swIntelGov.dbDuplicates"), out.duplicates.length],
        [t("swIntelGov.dbConflicts"), out.conflicts.length],
        [t("swIntelGov.dbOneOff"),
          <Money key="o" value={out.oneOff} size="md" />],
        [t("swIntelGov.dbBillChange"), <Money key="m"
          value={fils(out.monthlyAfter - out.monthlyBefore)} size="md"
          signed />]]} />
      {!isNeeds(em) && (
        <Card as="section" labelledBy="db-1" informational>
          <SectionHeader level={2} id="db-1" title={t("swIntelGov.dbEffect")} />
          <p className={s.infoText}>{t("swIntelGov.dbEffectLine", {
            before: bpsText(em.before.shareBps),
            after: bpsText(em.after.shareBps), gapBefore: em.before.gap,
            gapAfter: em.after.gap })}</p>
          {em.warnings.map((w) => (
            <Card key={w} variant="tinted" tone="attention" pad="sm">
              <p role="alert" className={s.infoText}>{w}</p>
            </Card>))}
        </Card>)}
      {edit && (
        <form className={s.row} onSubmit={(e) => {
          e.preventDefault();
          if (unitName.trim() === "") return;
          run({ op: "add-unit", draftId: d.id, name: unitName },
            t("swIntelGov.dbUnitAdded"));
          setUnitName("");
        }}>
          <input className={s.input} aria-label={t("swIntelGov.dbNewUnitName")}
            placeholder={t("swIntelGov.dbNewUnit")} value={unitName}
            onChange={(e) => setUnitName(e.target.value)} />
          <button type="submit" className={`${b.btn} ${b.secondary}`}
            disabled={unitName.trim() === ""}>
            {t("swIntelGov.dbAddUnit")}</button>
        </form>)}
      {p.mode === "totals" ? (
        <Card pad="none" informational>
        <div className={s.tableWrap}>
          <table className={s.table}>
            <caption className="visually-hidden">
              {t("swIntelGov.dbUnits")}</caption>
            <thead><tr><th scope="col">{t("swIntelGov.dbColUnit")}</th>
              <th scope="col" className={s.num}>
                {t("swIntelGov.dbColStaying")}</th>
              <th scope="col" className={s.num}>
                {t("swIntelGov.dbMarked")}</th>
              <th scope="col" className={s.num}>
                {t("swIntelGov.dbColBill")}</th>
              <th scope="col" className={s.num}>
                {t("swIntelGov.dbOneOff")}</th></tr>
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
        </div></Card>) : (
        <div className={s.board}>
          {d.units.map((u) => {
            const here = seed.people.filter((x) => d.assign[x.id] === u.id);
            const row = out.units.find((x) => x.unitId === u.id)!;
            return (
              <Card key={u.id} as="section" pad="sm"
                ariaLabel={t("swIntelGov.dbUnitLabel", { name: u.name })}
                informational={!edit} container={edit}>
                <div className={s.unitBody}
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
                      t("swIntelGov.dbMergeInto", { name: u.name })} value=""
                    onChange={(e) => e.target.value !== "" && run({
                      op: "merge", draftId: d.id, from: u.id,
                      into: e.target.value },
                    t("swIntelGov.dbMerged"))}>
                      <option value="">{t("swIntelGov.dbMergeThis")}</option>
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
                            t("swIntelGov.dbReportsTo",
                              { name: byId.get(mgr)!.name })}</span>
                        {edit && (
                          <span className={s.personRow}>
                            <select className={s.select} value=""
                              aria-label={t("swIntelGov.dbMovePerson",
                                { name: x.name })}
                              onChange={(e) => e.target.value !== "" &&
                                move(x.id, e.target.value)}>
                              <option value="">
                                {t("swIntelGov.dbMoveTo")}</option>
                              {d.units.filter((y) => y.id !== u.id).map((y) =>
                                <option key={y.id} value={y.id}>{y.name}
                                </option>)}
                            </select>
                            <select className={s.select} value={mgr ?? ""}
                              aria-label={t("swIntelGov.dbLineOf",
                                { name: x.name })}
                              onChange={(e) => run({ op: "manager",
                                draftId: d.id, personId: x.id,
                                managerId: e.target.value === "" ? null
                                  : e.target.value },
                              t("swIntelGov.dbLineSet"), {
                                op: "manager", draftId: d.id, personId: x.id,
                                managerId: mgr })}>
                              <option value="">
                                {t("swIntelGov.dbNoManager")}</option>
                              {seed.people.filter((y) => y.id !== x.id &&
                                !d.redundant.includes(y.id)).map((y) =>
                                <option key={y.id} value={y.id}>{y.name}
                                </option>)}
                            </select>
                            <button type="button" className={`${b.btn} ${
                              b.secondary}`} aria-pressed={red}
                            onClick={() => run({ op: "redundant",
                              draftId: d.id, personId: x.id, on: !red },
                            red ? t("swIntelGov.dbMarkOff")
                              : t("swIntelGov.dbMarkOn"), { op: "redundant",
                              draftId: d.id, personId: x.id, on: red })}>
                              {red ? t("swIntelGov.dbKeep")
                                : t("swIntelGov.dbMarkRedundant")}
                            </button>
                          </span>)}
                      </div>);
                  })}
                </div>
              </Card>);
          })}
        </div>)}
      {out.duplicates.length > 0 && (
        <Card as="section" labelledBy="db-2" informational>
          <SectionHeader level={2} id="db-2"
            title={t("swIntelGov.dbDuplicates")} />
          <ul className={s.lines}>
            {out.duplicates.map((x) => (
              <li key={`${x.jobKey}${String(x.grade)}`} className={s.line}>
                <span>{t(x.kind === "across" ? "swIntelGov.dbDupAcross"
                  : "swIntelGov.dbDupTwice", { title: x.title,
                  grade: x.grade, units: x.units.map((u) =>
                    `${u.name} (${String(u.count)})`)
                    .join(` ${t("swIntelGov.dbAnd")} `) })}</span>
                <StatusChip tone={x.kind === "across" ? "info"
                  : "attention"}>{x.kind === "across"
                  ? t("swIntelGov.dbSameRole") : t("swIntelGov.dbDoubled")}
                </StatusChip>
              </li>))}
          </ul>
        </Card>)}
      {out.conflicts.length > 0 && p.mode !== "totals" && (
        <Card as="section" labelledBy="db-3" informational>
          <SectionHeader level={2} id="db-3"
            title={t("swIntelGov.dbConflictsHead")} />
          <ul className={s.lines}>
            {out.conflicts.map((c) => (
              <li key={`${c.personId}${c.kind}`} className={s.line}>
                <span>{byId.get(c.personId)?.name}: {c.text} (
                  {byId.get(c.managerId)?.name})</span>
                <StatusChip tone={c.kind === "manager-grade" ? "attention"
                  : "info"}>{c.kind === "manager-grade"
                  ? t("swIntelGov.dbGrade") : t("swIntelGov.dbLine")}
                </StatusChip>
              </li>))}
          </ul>
        </Card>)}
      {p.mode !== "totals" && out.costs.length > 0 && (
        <Card as="section" labelledBy="db-4" informational>
          <SectionHeader level={2} id="db-4"
            title={t("swIntelGov.dbCostHead")} />
          <p className={s.muted}>{t("swIntelGov.dbCostNote")}
            {out.authorised > 0 && ` ${t("swIntelGov.dbCostAuth",
              { n: String(out.authorised) })}`}</p>
          <div className={s.tableWrap}>
            <table className={s.table}>
              <caption className="visually-hidden">
                {t("swIntelGov.dbCostsCaption")}</caption>
              <thead><tr><th scope="col">{t("swIntelGov.dbColPerson")}</th>
                <th scope="col">{t("swIntelGov.dbColUnit")}</th>
                <th scope="col" className={s.num}>
                  {t("swIntelGov.dbColNotice")}</th>
                <th scope="col" className={s.num}>
                  {t("swIntelGov.dbColGratuity")}</th>
                <th scope="col" className={s.num}>
                  {t("swIntelGov.dbColLeavePay")}</th>
                <th scope="col" className={s.num}>
                  {t("swIntelGov.dbColInLieu")}</th>
                <th scope="col" className={s.num}>
                  {t("swIntelGov.dbColTotal")}</th></tr></thead>
              <tbody>
                {out.costs.map((c) => (
                  <tr key={c.personId}>
                    <td>{byId.get(c.personId)!.name}{c.reason !== null &&
                      <span className={s.muted}> {c.reason}</span>}
                    {byId.get(c.personId)!.uaeNational && <span
                      className={s.muted}> {t("swIntelGov.dbNational")}
                    </span>}</td>
                    <td>{unitName_(c.unitId)}</td>
                    <td className={s.num}>{c.noticeDays ?? ""}</td>
                    {[c.gratuity, c.leavePay, c.payInLieu, c.total].map(
                      (v, i) => <td key={i} className={s.num}>{v === null
                        ? "" : <Money value={v} size="sm" />}</td>)}
                  </tr>))}
              </tbody>
            </table>
          </div>
        </Card>)}
      <div className={s.row}>
        <DownloadDoc filename={`structure-${d.id}`}
          doc={() => mergeDoc(d, out, seed, asOf, p.mode !== "totals")} />
        {edit && (
          <button type="button" className={`${b.btn} ${b.secondary}`}
            aria-pressed={d.shared} onClick={() => run({ op: "share",
              draftId: d.id, on: !d.shared }, d.shared
              ? t("swIntelGov.dbUnshareToast")
              : t("swIntelGov.dbShareToast"), {
              op: "share", draftId: d.id, on: d.shared })}>
            {d.shared ? t("swIntelGov.dbUnshare")
              : t("swIntelGov.dbShare")}</button>)}
      </div>
      <p className={s.muted}>{t("swIntelGov.dbMovedLive",
        { n: out.moved })}</p>
    </div>
  );
}

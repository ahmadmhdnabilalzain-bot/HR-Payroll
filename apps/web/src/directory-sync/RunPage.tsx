import {
  connectorOf,
  writesOfPlan,
  type SyncPlan,
} from "@payroll/engine";
import { useState } from "react";
import { hrefOf } from "../demo/route";
import { Outside } from "../shell/Outside";
import { Page } from "../ledger/bits";
import b from "../ui/button.module.css";
import { PageFoot, PageHead } from "../ui/templates";
import l from "../ledger/ledger.module.css";
import { DirSwitch } from "./DirSwitch";
import { type DirStep, runRef, type RunView } from "./model";
import { useDir, type DirUse } from "./useDir";
import type { DirWhy } from "./rules";
import { WHY_KEY } from "./why";
import { ACCESS_ROLES } from "@payroll/demo-data";

/** The five lists of a preview. Identity fields only. */
function Preview({ o, plan }: { o: DirUse; plan: SyncPlan }) {
  const { tk } = o;
  const seat = (id: string): string =>
    ACCESS_ROLES.find((r) => r.id === id)?.label ?? id;
  const c = plan.counts;
  const field = (f: string): string => tk(`directorySync.field.${f}`);
  return (
    <>
      <p className={l.note} data-testid="dir-counts">
        {tk("directorySync.counts", { create: c.create, update: c.update,
          disable: c.disable, conflicts: c.conflicts, flags: c.flags })}
      </p>
      <p className={l.note}>{tk("directorySync.whyCounts")}</p>
      <h2 className={l.h2}>{tk("directorySync.secCreate")}</h2>
      <p className={l.note}>{tk("directorySync.whyCreate")}</p>
      {plan.create.length === 0 ? <p className={l.note}>
        {tk("directorySync.none")}</p> : (
        <table className={l.table}><tbody>{plan.create.map((r) => (
          <tr key={r.employeeNumber}><th scope="row" className={l.mono}>
            {r.employeeNumber}</th><td>{r.name}</td>
          <td>{seat(r.values.seat)}</td></tr>))}</tbody></table>)}
      <h2 className={l.h2}>{tk("directorySync.secUpdate")}</h2>
      <p className={l.note}>{tk("directorySync.whyUpdate")}</p>
      {plan.update.length === 0 ? <p className={l.note}>
        {tk("directorySync.none")}</p> : (
        <table className={l.table}><tbody>{plan.update.map((r, i) => (
          <tr key={`${r.employeeNumber}-${r.field}-${i}`}>
            <th scope="row" className={l.mono}>{r.employeeNumber}</th>
            <td>{r.name}</td><td>{field(r.field)}</td>
            <td>{r.from}</td><td>{r.to}</td>
            <td>{tk(r.side === "hr" ? "directorySync.sideHr"
              : "directorySync.sideDir")}</td></tr>))}</tbody></table>)}
      <h2 className={l.h2}>{tk("directorySync.secDisable")}</h2>
      <p className={l.note}>{tk("directorySync.whyDisable")}</p>
      {plan.disable.length === 0 ? <p className={l.note}>
        {tk("directorySync.none")}</p> : (
        <table className={l.table}><tbody>{plan.disable.map((r) => (
          <tr key={r.employeeNumber}><th scope="row" className={l.mono}>
            {r.employeeNumber}</th><td>{r.name}</td></tr>))}</tbody>
        </table>)}
      <h2 className={l.h2}>{tk("directorySync.secConflicts")}</h2>
      <p className={l.note}>{tk("directorySync.whyConflicts")}</p>
      {plan.conflicts.length === 0 ? <p className={l.note}>
        {tk("directorySync.none")}</p> : (
        <table className={l.table}><tbody>{plan.conflicts.map((r, i) => (
          <tr key={`${r.employeeNumber}-${r.field}-${i}`}>
            <th scope="row" className={l.mono}>{r.employeeNumber}</th>
            <td>{r.name}</td><td>{field(r.field)}</td>
            <td>{r.hr}</td><td>{r.directory}</td></tr>))}</tbody>
        </table>)}
      <h2 className={l.h2}>{tk("directorySync.secFlags")}</h2>
      <p className={l.note}>{tk("directorySync.whyFlags")}</p>
      {plan.flags.length === 0 ? <p className={l.note}>
        {tk("directorySync.none")}</p> : (
        <table className={l.table}><tbody>{plan.flags.map((r, i) => (
          <tr key={`${r.employeeNumber}-${i}`}>
            <th scope="row" className={l.mono}>{r.employeeNumber}</th>
            <td>{r.name}</td><td>{tk(r.kind === "unmatched"
              ? "directorySync.flagUnmatched"
              : "directorySync.flagDisabled")}</td></tr>))}</tbody>
        </table>)}
    </>
  );
}

/**
 * `#/directory-sync/run`: prepare a preview (HR or the General manager),
 * then sign it off or decline it (IT), then apply it (IT). A dry run
 * previews and logs and is never signed off or applied. Nothing is
 * deleted, and a disable waits in the preview like every other row.
 */
export function RunPage() {
  const o = useDir();
  const { now, open, runs, edit, it, step, tk } = o;
  const [dry, setDry] = useState(true);
  const [why, setWhy] = useState<DirWhy | null>(null);
  const [msg, setMsg] = useState("");
  if (!o.see) return <Outside />;
  const act = (s: DirStep, key: string, vars?: Record<string, number>)
    : void => {
    const w = step(s);
    setWhy(w);
    setMsg(w === null ? tk(key, vars) : "");
  };
  const shown: SyncPlan = open === null ? now.plan : open.prepare.plan;
  const on = now.setting.on;
  const applyNow = (r: RunView): void => {
    const writes = writesOfPlan(r.prepare.plan);
    const result = connectorOf(r.prepare.connector).write(writes);
    act({ kind: "apply", run: r.seq, writes, result },
      "directorySync.msg.applied", { hr: result.hr,
        directory: result.directory, created: result.created,
        disabled: result.disabled });
  };
  return (
    <Page>
      <PageHead title={tk("directorySync.runTitle")}
        lede={tk("directorySync.runLede")} />
      <DirSwitch />
      {!on ? (
        <section className={l.card}>
          <p className={l.note}>{tk("directorySync.offLine")}</p>
          <div className={l.acts}>
            <a className={`${b.btn} ${b.secondary}`}
              href={hrefOf("directory-sync", "setup")}>
              {tk("directorySync.toSetup")}</a>
          </div>
        </section>
      ) : (
        <>
          <section className={l.card}
            aria-label={tk("directorySync.previewTitle")}>
            <h2 className={l.h2}>{tk("directorySync.previewTitle")}</h2>
            <p className={l.note}>{open === null
              ? tk("directorySync.previewNow")
              : tk("directorySync.previewRun", { ref: runRef(open.seq),
                status: tk(`directorySync.status.${open.status}`) })}</p>
            <p className={l.note}>{tk("directorySync.previewNote")}</p>
            <p className={l.note}>{tk("directorySync.autoNone")}</p>
            <Preview o={o} plan={shown} />
            {open === null && edit && (
              <div className={l.acts}>
                <label className={l.note}>
                  <input type="checkbox" checked={dry}
                    onChange={(e) => setDry(e.target.checked)} />{" "}
                  {tk("directorySync.dryRun")}
                </label>
                <button type="button" className={`${b.btn} ${b.primary}`}
                  onClick={() => act({ kind: "prepare",
                    connector: now.setting.connector, dryRun: dry,
                    plan: now.plan }, "directorySync.msg.prepared")}>
                  {tk("directorySync.prepare")}</button>
              </div>)}
            {open !== null && it && open.status === "prepared" && (
              <div className={l.acts}>
                <button type="button" className={`${b.btn} ${b.primary}`}
                  onClick={() => act({ kind: "signoff", run: open.seq },
                    "directorySync.msg.signedOff")}>
                  {tk("directorySync.signOff")}</button>
                <button type="button" className={`${b.btn} ${b.secondary}`}
                  onClick={() => act({ kind: "decline", run: open.seq },
                    "directorySync.msg.declined")}>
                  {tk("directorySync.decline")}</button>
              </div>)}
            {open !== null && it && open.status === "signed-off" && (
              <div className={l.acts}>
                <button type="button" className={`${b.btn} ${b.primary}`}
                  onClick={() => applyNow(open)}>
                  {tk("directorySync.apply")}</button>
              </div>)}
            {msg !== "" && <p className={l.note} role="status">{msg}</p>}
            {why !== null && <p className={l.alert} role="alert">
              {tk(WHY_KEY[why])}</p>}
          </section>
          <section className={l.card}
            aria-label={tk("directorySync.runsTitle")}>
            <h2 className={l.h2}>{tk("directorySync.runsTitle")}</h2>
            {runs.length === 0 ? <p className={l.note}>
              {tk("directorySync.runsNone")}</p> : (
              <table className={l.table}>
                <thead><tr>
                  <th scope="col">{tk("directorySync.colRun")}</th>
                  <th scope="col">{tk("directorySync.colWhen")}</th>
                  <th scope="col">{tk("directorySync.colWho")}</th>
                  <th scope="col">{tk("directorySync.colStatus")}</th>
                </tr></thead>
                <tbody>{[...runs].reverse().map((r) => (
                  <tr key={r.seq}>
                    <td className={l.mono}>{runRef(r.seq)}</td>
                    <td>{o.day(r.prepare.at)} {o.time(r.prepare.at)}</td>
                    <td>{o.name(r.prepare.by)}</td>
                    <td>{tk(`directorySync.status.${r.status}`)}</td>
                  </tr>))}</tbody>
              </table>)}
          </section>
        </>
      )}
      <PageFoot />
    </Page>
  );
}

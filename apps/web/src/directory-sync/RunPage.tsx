import {
  connectorOf,
  writesOfPlan,
  type DirRunStatus,
  type SyncPlan,
} from "@payroll/engine";
import { useState, type ReactNode } from "react";
import { hrefOf } from "../demo/route";
import { Outside } from "../shell/Outside";
import b from "../ui/button.module.css";
import { Card, SectionHeader, StatusChip, type KitTone } from "../ui/kit";
import { PageFoot, PageHead } from "../ui/templates";
import c from "./sync.module.css";
import { type DirStep, runRef, type RunView } from "./model";
import { useDir, type DirUse } from "./useDir";
import type { DirWhy } from "./rules";
import { WHY_KEY } from "./why";
import { seatLabelOf } from "../demo/data/adapter";

/** The tone of each run's status: the word says it, the tone helps. */
const TONE: Record<DirRunStatus, KitTone> = {
  prepared: "attention",
  "signed-off": "info",
  applied: "positive",
  declined: "critical",
  "dry-run": "neutral",
};

/** One list of a preview: its title, why it is there, and its rows
 * (or the one word "none" when it has no rows). */
function Sub(p: { id: string; title: string; why: string;
  none?: string | undefined; children: ReactNode }) {
  return (
    <Card as="section" variant="flat" pad="sm" informational
      labelledBy={p.id}>
      <SectionHeader id={p.id} title={p.title} />
      <p className={c.note}>{p.why}</p>
      {p.none !== undefined ? <p className={c.note}>{p.none}</p>
        : <div className={c.scroll}>{p.children}</div>}
    </Card>
  );
}

/** The five lists of a preview. Identity fields only. */
function Preview({ o, plan }: { o: DirUse; plan: SyncPlan }) {
  const { tk } = o;
  const seat = (id: string): string =>
    seatLabelOf(id);
  const k = plan.counts;
  const field = (f: string): string => tk(`directorySync.field.${f}`);
  const none = tk("directorySync.none");
  return (
    <>
      <p className={c.note} data-testid="dir-counts">
        {tk("directorySync.counts", { create: k.create, update: k.update,
          disable: k.disable, conflicts: k.conflicts, flags: k.flags })}
      </p>
      <p className={c.note}>{tk("directorySync.whyCounts")}</p>
      <Sub id="dir-sec-create" title={tk("directorySync.secCreate")}
        why={tk("directorySync.whyCreate")}
        none={plan.create.length === 0 ? none : undefined}>
        <table className={c.table}><tbody>{plan.create.map((r) => (
          <tr key={r.employeeNumber}><th scope="row" className={c.mono}>
            {r.employeeNumber}</th><td>{r.name}</td>
          <td>{seat(r.values.seat)}</td></tr>))}</tbody></table>
      </Sub>
      <Sub id="dir-sec-update" title={tk("directorySync.secUpdate")}
        why={tk("directorySync.whyUpdate")}
        none={plan.update.length === 0 ? none : undefined}>
        <table className={c.table}><tbody>{plan.update.map((r, i) => (
          <tr key={`${r.employeeNumber}-${r.field}-${i}`}>
            <th scope="row" className={c.mono}>{r.employeeNumber}</th>
            <td>{r.name}</td><td>{field(r.field)}</td>
            <td>{r.from}</td><td>{r.to}</td>
            <td>{tk(r.side === "hr" ? "directorySync.sideHr"
              : "directorySync.sideDir")}</td></tr>))}</tbody></table>
      </Sub>
      <Sub id="dir-sec-disable" title={tk("directorySync.secDisable")}
        why={tk("directorySync.whyDisable")}
        none={plan.disable.length === 0 ? none : undefined}>
        <table className={c.table}><tbody>{plan.disable.map((r) => (
          <tr key={r.employeeNumber}><th scope="row" className={c.mono}>
            {r.employeeNumber}</th><td>{r.name}</td></tr>))}</tbody>
        </table>
      </Sub>
      <Sub id="dir-sec-conflicts" title={tk("directorySync.secConflicts")}
        why={tk("directorySync.whyConflicts")}
        none={plan.conflicts.length === 0 ? none : undefined}>
        <table className={c.table}><tbody>{plan.conflicts.map((r, i) => (
          <tr key={`${r.employeeNumber}-${r.field}-${i}`}>
            <th scope="row" className={c.mono}>{r.employeeNumber}</th>
            <td>{r.name}</td><td>{field(r.field)}</td>
            <td>{r.hr}</td><td>{r.directory}</td></tr>))}</tbody>
        </table>
      </Sub>
      <Sub id="dir-sec-flags" title={tk("directorySync.secFlags")}
        why={tk("directorySync.whyFlags")}
        none={plan.flags.length === 0 ? none : undefined}>
        <table className={c.table}><tbody>{plan.flags.map((r, i) => (
          <tr key={`${r.employeeNumber}-${i}`}>
            <th scope="row" className={c.mono}>{r.employeeNumber}</th>
            <td>{r.name}</td><td>{tk(r.kind === "unmatched"
              ? "directorySync.flagUnmatched"
              : "directorySync.flagDisabled")}</td></tr>))}</tbody>
        </table>
      </Sub>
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
    <div className={c.page}>
      <PageHead title={tk("directorySync.runTitle")}
        lede={tk("directorySync.runLede")} />
      {!on ? (
        <Card as="section" container>
          <p className={c.note}>{tk("directorySync.offLine")}</p>
          <div className={c.acts}>
            <a className={`${b.btn} ${b.secondary}`}
              href={hrefOf("directory-sync", "setup")}>
              {tk("directorySync.toSetup")}</a>
          </div>
        </Card>
      ) : (
        <>
          <Card as="section" container
            ariaLabel={tk("directorySync.previewTitle")}>
            <SectionHeader title={tk("directorySync.previewTitle")} />
            <div className={c.body}>
              <p className={c.note}>{open === null
                ? tk("directorySync.previewNow")
                : tk("directorySync.previewRun", { ref: runRef(open.seq),
                  status: tk(`directorySync.status.${open.status}`) })}</p>
              <p className={c.note}>{tk("directorySync.previewNote")}</p>
              <p className={c.note}>{tk("directorySync.autoNone")}</p>
              <Preview o={o} plan={shown} />
              {open === null && edit && (
                <div className={c.acts}>
                  <label className={c.choice}>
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
                <div className={c.acts}>
                  <button type="button" className={`${b.btn} ${b.primary}`}
                    onClick={() => act({ kind: "signoff", run: open.seq },
                      "directorySync.msg.signedOff")}>
                    {tk("directorySync.signOff")}</button>
                  <button type="button"
                    className={`${b.btn} ${b.secondary}`}
                    onClick={() => act({ kind: "decline", run: open.seq },
                      "directorySync.msg.declined")}>
                    {tk("directorySync.decline")}</button>
                </div>)}
              {open !== null && it && open.status === "signed-off" && (
                <div className={c.acts}>
                  <button type="button" className={`${b.btn} ${b.primary}`}
                    onClick={() => applyNow(open)}>
                    {tk("directorySync.apply")}</button>
                </div>)}
              {msg !== "" && <p className={c.note} role="status">{msg}</p>}
            </div>
            {why !== null && (
              <Card as="div" variant="tinted" tone="critical" pad="sm"
                informational>
                <p role="alert" className={c.alert}>{tk(WHY_KEY[why])}</p>
              </Card>
            )}
          </Card>
          <Card as="section" informational
            ariaLabel={tk("directorySync.runsTitle")}>
            <SectionHeader title={tk("directorySync.runsTitle")} />
            <div className={c.body}>
              {runs.length === 0 ? <p className={c.note}>
                {tk("directorySync.runsNone")}</p> : (
                <div className={c.scroll}>
                  <table className={c.table}>
                    <thead><tr>
                      <th scope="col">{tk("directorySync.colRun")}</th>
                      <th scope="col">{tk("directorySync.colWhen")}</th>
                      <th scope="col">{tk("directorySync.colWho")}</th>
                      <th scope="col">{tk("directorySync.colStatus")}</th>
                    </tr></thead>
                    <tbody>{[...runs].reverse().map((r) => (
                      <tr key={r.seq}>
                        <td className={c.mono}>{runRef(r.seq)}</td>
                        <td>{o.day(r.prepare.at)} {o.time(r.prepare.at)}</td>
                        <td>{o.name(r.prepare.by)}</td>
                        <td><StatusChip tone={TONE[r.status]}>
                          {tk(`directorySync.status.${r.status}`)}
                        </StatusChip></td>
                      </tr>))}</tbody>
                  </table>
                </div>)}
            </div>
          </Card>
        </>
      )}
      <PageFoot />
    </div>
  );
}

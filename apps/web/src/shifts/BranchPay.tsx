import { useState } from "react";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { useLocale } from "../i18n/LocaleProvider";
import { Card, SectionHeader } from "../ui/kit";
import { DownloadDoc } from "../ui/DownloadDoc";
import { Money } from "../ui/Money";
import b from "../ui/button.module.css";
import { StatusPill } from "../ui/templates";
import { useShiftsAct } from "./act";
import { payDoc } from "./docs";
import { branchFigures } from "./figures";
import { buildView, type Scope } from "./model";
import { audit, doer } from "./ops";
import { Frame } from "./parts";
import { FileSplit, Loans } from "./PayParts";
import type { Where } from "./route";
import s from "./shifts.module.css";
import { SalaryFile, salaryFile } from "../tenant/say";

/**
 * October's pay run, branch by branch. Every row is a piece of the one
 * company run and the rows add up to it. The branch manager signs off
 * their branch; HR consolidates; the salary file stays one file.
 */
export function BranchPay(p: { where: Where; scope: Scope }) {
  const { t } = useLocale();
  const { data: d, state } = useDemo();
  const v = buildView(d, state.shifts);
  const act = useShiftsAct();
  const f = branchFigures(d, v);
  const sh = state.shifts;
  const me = personFor(d, state.role);
  const cal = d.payCalendar();
  const [why, setWhy] = useState<Record<string, string>>({});
  const unsigned = f.rows.filter((r) => sh.paySigned[r.id] === undefined);
  const ready = unsigned.every((r) => (why[r.id] ?? "").trim() !== "");
  const mayCons = state.role === "hr" && !state.readOnly;
  const who = (id: string): string => d.shifts.people.find((x) =>
    x.id === id)?.name ?? id;
  const signedWords = Object.fromEntries(f.rows.map((r) => [r.id,
    sh.paySigned[r.id] === undefined ? t("swShifts.bpWaiting")
      : t("swShifts.bpSignedBy", { name: who(sh.paySigned[r.id]!.by) })]));
  const rows = state.role === "manager" ? f.rows.filter((r) =>
    p.scope.branchIds.includes(r.id)) : f.rows;
  return (
    <Frame where={p.where} scope={p.scope} pick="none"
      title={t("swShifts.bpTitle")}
      lede={t("swShifts.bpLede", { file: salaryFile() })}
      actions={state.role === "manager" ? undefined : (
        <DownloadDoc doc={() => payDoc(d, v, signedWords)}
          filename="pay-run-by-branch-2026-10.pdf" />)}>
      <Card as="section" labelledBy="cal-h" informational>
        <SectionHeader level={2} id="cal-h"
          title={t("swShifts.bpCalHead")} />
        <div className={s.scroll}><table className={s.grid}>
          <caption className="visually-hidden">{t(
            "swShifts.bpCalCaption")}</caption>
          <thead><tr><th scope="col">{t("swShifts.bpColStep")}</th>
            <th scope="col">{t("swShifts.bpColPlanned")}</th>
          {d.shifts.branches.map((x) => <th key={x.id} scope="col">
            {x.name}</th>)}</tr></thead>
          <tbody>
            {[["cut", t("swShifts.bpStepCut"), cal.cutOff],
              ["branch", t("swShifts.bpStepBranch"), cal.asOf],
              ["hr", t("swShifts.bpStepHr"), cal.asOf],
              ["gm", t("swShifts.bpStepGm"), cal.approveBy],
              ["file", t("swShifts.bpStepFile", { file: SalaryFile() }),
                cal.sifDue],
              ["pay", t("swShifts.bpStepPay"), cal.payday]]
              .map(([k, label, iso]) => (
              <tr key={k}><th scope="row">{label}</th>
                <td>{d.shifts.lib.dayWord(iso!)}</td>
                {d.shifts.branches.map((br) => <td key={br.id}>
                  {k === "branch" ? signedWords[br.id] : k === "hr" &&
                    sh.consolidated !== null ? t("swShifts.bpConsolidated")
                    : ""}</td>)}
              </tr>
            ))}
          </tbody>
        </table></div>
        <p className={s.muted}>{t("swShifts.bpCalNote")}</p>
      </Card>
      <Card as="section" labelledBy="sum-h">
        <SectionHeader level={2} id="sum-h"
          title={t("swShifts.bpRunHead")} />
        <div className={s.scroll} role="region" tabIndex={0}
          aria-label={t("swShifts.bpRunAria")}><table
          className={s.grid}>
          <thead><tr><th scope="col">{t("swShifts.bpColBranch")}</th>
            <th scope="col" className={s.num}>{t("swShifts.bpColPeople")}
            </th><th scope="col" className={s.num}>{t(
              "swShifts.bpColGross")}</th><th scope="col"
            className={s.num}>{t("swShifts.bpColOt")}</th><th scope="col"
            className={s.num}>{t("swShifts.bpColNet")}</th>
          <th scope="col">{t("swShifts.bpColSign")}</th></tr></thead>
          <tbody>
            {rows.map((r) => {
              const sg = sh.paySigned[r.id];
              const mine = p.scope.canPlan(r.id) && state.role ===
                "manager";
              return (
                <tr key={r.id}>
                  <th scope="row">{r.name}<br /><span className={s.muted}>
                    {r.costCentre}</span></th>
                  <td className={s.num}>{r.pay.headcount}</td>
                  <td className={s.num}><Money value={r.pay.gross}
                    size="sm" tween={false} /></td>
                  <td className={s.num}><Money value={r.pay.extra}
                    size="sm" tween={false} /></td>
                  <td className={s.num}><Money value={r.pay.net} size="sm"
                    tween={false} /></td>
                  <td>
                    <div className={s.signCell}>
                      {sg !== undefined ? (
                        <>
                          <StatusPill tone="ok">{t("swShifts.bpSignedBy", {
                            name: who(sg.by) })}</StatusPill>
                          {sg.by === me && (
                            <button type="button" className={`${b.btn} ` +
                              b.quiet} onClick={() => act([{ k: "del",
                              f: "paySigned", key: r.id }], audit(
                              "pay.branch-sign-off-undone", "{who} took " +
                                `back the sign off of ${r.name}.`,
                              "branch-pay", r.id, `${r.name} pay`),
                            "Sign off taken back.")}>{t(
                              "swShifts.bpTakeBack")}</button>
                          )}
                        </>
                      ) : (
                        <>
                          <StatusPill tone="warn">{t("swShifts.bpWaitingFor", {
                            name: who(d.shifts.branch(r.id).managerId) })}
                          </StatusPill>
                          {mine && (
                            <button type="button" className={`${b.btn} ` +
                              b.primary} onClick={() => act([{ k: "put",
                              f: "paySigned", key: r.id, v: doer(d,
                                state.role, me) }], audit(
                              "pay.branch-signed-off", "{who} signed off " +
                                `the October pay of ${r.name}.`,
                              "branch-pay", r.id, `${r.name} pay`),
                            `${r.name} signed off.`)}>{t(
                              "swShifts.bpSignBranch", { name: r.name })}
                          </button>
                          )}
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
          {state.role !== "manager" && (
            <tfoot><tr><th scope="row">{t("swShifts.bpCompany")}</th>
            <td className={s.num}>
              {f.rows.reduce((n, r) => n + r.pay.headcount, 0)}</td>
            <td className={s.num}><Money value={f.totals.gross} size="sm"
              tween={false} /></td><td className={s.num}><Money
              value={f.totals.extra} size="sm" tween={false} /></td>
            <td className={s.num}><Money value={f.totals.net} size="sm"
              tween={false} /></td><td /></tr></tfoot>
          )}
        </table></div>
      </Card>
      {state.role !== "manager" && (
        <Card as="section" labelledBy="tie-h" informational>
          <SectionHeader level={2} id="tie-h"
            title={t("swShifts.bpTieHead")} />
          <dl className={s.tie}>
            {f.tie.map((x) => (
              <div key={x.id} style={{ display: "contents" }}>
                <dt>{x.label}</dt>
                <dd>{x.id === "people" ? String(x.branches)
                  : <Money value={x.branches} size="sm" tween={false} />}
                </dd>
                <dd>{x.ok ? t("swShifts.bpTieOk")
                  : t("swShifts.bpTieNo")}</dd>
              </div>
            ))}
          </dl>
        </Card>
      )}
      {mayCons && (
        <Card as="section" labelledBy="con-h">
          <SectionHeader level={2} id="con-h"
            title={t("swShifts.bpConHead")} />
          {sh.consolidated !== null ? (
            <>
              <p>{t(Object.keys(sh.consolidated.reasons).length > 0
                ? "swShifts.bpConDoneWhy" : "swShifts.bpConDone", {
                  name: who(sh.consolidated.by),
                  date: sh.consolidated.on })}</p>
              <div className={s.row}><button type="button"
                className={`${b.btn} ${b.quiet}`} onClick={() => act([{
                  k: "set", f: "consolidated", v: null }], audit(
                  "pay.branches-unconsolidated", "{who} took back the " +
                    "consolidation of branch pay.", "branch-pay", "all",
                  "Branch pay"), "Consolidation taken back.")}>{t(
                  "swShifts.bpTakeBack")}</button></div>
            </>
          ) : (
            <>
              <p className={s.muted}>{t("swShifts.bpConHelp")}</p>
              {unsigned.map((r) => (
                <label key={r.id} className={s.field}>
                  <span>{t("swShifts.bpConWhy", { name: r.name })}</span>
                  <input value={why[r.id] ?? ""} onChange={(e) => setWhy({
                    ...why, [r.id]: e.target.value })} />
                </label>
              ))}
              <div className={s.row}><button type="button"
                className={`${b.btn} ${b.primary}`}
                disabled={!ready || !f.tie.every((t) => t.ok)}
                onClick={() => act([{ k: "set", f: "consolidated", v: {
                  ...doer(d, state.role, me), reasons: Object.fromEntries(
                    unsigned.map((r) => [r.id, why[r.id]!.trim()])) } }],
                audit("pay.branches-consolidated", "{who} consolidated the " +
                  "branch pay into the company run.", "branch-pay", "all",
                "Branch pay"), "Branch pay consolidated.")}>
                {t("swShifts.bpConBtn")}</button></div>
            </>
          )}
        </Card>
      )}
      {state.role !== "manager" && <FileSplit />}
      {state.role !== "manager" && <Loans where={p.where} scope={p.scope} />}
    </Frame>
  );
}

import { useState } from "react";
import { fils, type Fils } from "@payroll/engine";
import type { MeritRow } from "./source";
import { useMakerChecker } from "../../demo/makerChecker";
import { hrefOf } from "../../demo/route";
import { useDemo } from "../../demo/state";
import {
  signedOffIds,
  type PlanItem,
  type PlanProposal,
} from "../../demo/planning-state";
import { formatDate } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import b from "../../ui/button.module.css";
import { Money } from "../../ui/Money";
import { useToast } from "../../ui/Toast";
import type { PdfDoc } from "../../pdf";
import { ApprovalForm, FilterList, type FormValues } from "../../ui/templates";
import { Avatar, Card, SectionHeader, StatusChip } from "../../ui/kit";
import type { KitTone } from "../../ui/kit";
import { useMaskText } from "../../ui/mask";
import { useMoney } from "../fmt";
import { usePlanningSource } from "./load";
import { SheetToggle } from "../../grid/SheetPage";
import { CompSheet } from "../../grid/sheets/CompSheet";
import s from "./planning.module.css";

type Row = MeritRow & { proposal: PlanProposal | null;
  signed: PlanItem | null };

const stepFils = (step: Fils, n: number): Fils => fils(step * BigInt(n));

/** P67: compensation planning. HR proposes, the GM signs off a batch. */
export function CompensationScreen() {
  const src = usePlanningSource();
  const m = src.merit;
  const { lang, t } = useLocale();
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const mc = useMakerChecker();
  const { signed: plus, m: money } = useMoney();
  const maskText = useMaskText();
  const [open, setOpen] = useState(false);
  const [sheet, setSheet] = useState(false);
  const done = signedOffIds(state);
  const item = (id: string): PlanItem | null => state.planBatches
    .flatMap((x) => x.items).find((i) => i.employeeId === id) ?? null;
  const rows: Row[] = m.rows.map((r) => ({ ...r,
    proposal: state.planProposals[r.employeeId] ?? null,
    signed: done.has(r.employeeId) ? item(r.employeeId) : null }));
  const live = rows.filter((r) => r.signed === null && r.proposal !== null);
  const usedIn = (dept: string, except?: string): number => live
    .filter((r) => r.departmentId === dept && r.employeeId !== except)
    .reduce((n, r) => n + r.proposal!.steps, 0);
  const isHr = state.role === "hr";
  const canPropose = rows.filter((r) => r.noneReason === null &&
    r.signed === null);
  const who = (id: string): string => data.employee(id).name.en;
  const codeOf = (r: Row): "signed" | "proposed" | "none" | "can" =>
    r.signed !== null ? "signed" : r.proposal !== null ? "proposed"
      : r.noneReason !== null ? "none" : "can";
  const toneOf = (c: ReturnType<typeof codeOf>): KitTone =>
    c === "signed" ? "positive" : c === "proposed" ? "info"
      : c === "can" ? "accent" : "neutral";
  const statusOf = (r: Row): string => {
    const c = codeOf(r);
    return c === "signed" ? t("swReports.cpStSigned")
      : c === "proposed" ? t("swReports.cpStProposed")
        : c === "none" ? t("swReports.cpStNone")
          : t("swReports.cpStCan");
  };

  const submit = (v: FormValues): string | null => {
    const r = rows.find((x) => x.employeeId === v["person"]);
    if (r === undefined) return t("swReports.cpChoosePerson");
    const n = Number(v["steps"] ?? "");
    if (!Number.isInteger(n) || n < 0) return t("swReports.cpChooseSteps");
    if (r.signed !== null) {
      return t("swReports.cpAlready", { name: r.name });
    }
    if (n > r.allowedSteps) {
      return t("swReports.cpGuidelineAllows", { name: r.name,
        count: r.allowedSteps });
    }
    const pool = m.pools.find((p) => p.departmentId === r.departmentId)!;
    const left = pool.poolSteps - usedIn(r.departmentId, r.employeeId);
    if (n > left) {
      return t("swReports.cpPoolLeft", { dept: r.departmentText,
        count: left });
    }
    const before = r.proposal;
    dispatch({ type: "plan-set", employeeId: r.employeeId,
      proposal: n === 0 ? null : { steps: n, by: mc.makerId,
        role: state.role, on: mc.today } });
    toast.show(n === 0 ? t("swReports.cpCleared", { name: r.name })
      : t("swReports.cpProposedToast", { name: r.name,
        checker: mc.checker }),
    () => dispatch({ type: "plan-set", employeeId: r.employeeId,
      proposal: before }));
    return null;
  };

  const signOff = (): void => {
    const items: PlanItem[] = live.map((r) => ({
      employeeId: r.employeeId, name: r.name,
      departmentId: r.departmentId, departmentText: r.departmentText,
      steps: r.proposal!.steps, from: r.basic,
      to: fils(r.basic + stepFils(m.step, r.proposal!.steps)),
      effective: m.effectiveText }));
    const id = `plan-batch-${state.nextPlan}`;
    dispatch({ type: "plan-signoff", items, by: mc.makerId,
      role: state.role, on: mc.today });
    toast.show(t("swReports.cpSignedToast", { count: items.length }),
      () => dispatch({ type: "plan-unsign", id }));
  };

  const primary = isHr ? (
    <button type="button" className={`${b.btn} ${b.secondary}`}
      onClick={() => setOpen(true)}>
      {t("swReports.cpPropose")}</button>
  ) : state.role === "gm" ? (
    <button type="button" className={`${b.btn} ${b.secondary}`}
      disabled={live.length === 0} onClick={signOff}>
      {live.length === 0 ? t("swReports.cpNothing")
        : t("swReports.cpSignOffN", { count: live.length })}</button>
  ) : null;
  const hasNotes = m.left.length > 0 || state.planBatches.length > 0 ||
    (isHr && live.length > 0);
  const options = [0, 1, 2, 3].filter((n) => n === 0 ||
    canPropose.some((r) => r.allowedSteps >= n));
  if (sheet) {
    return <CompSheet title={t("swReports.cpSheetTitle")}
      rows={rows.map((r) => ({ ...r, signedSteps: r.signed?.steps ?? null }))}
      poolSteps={Object.fromEntries(m.pools.map((x) =>
        [x.departmentId, x.poolSteps]))} stepFils={m.step}
      back={<SheetToggle on onChange={setSheet} />} />;
  }
  return (
    <>
      <FilterList title={t("swReports.cpTitle")}
        lede={t("swReports.cpLede", { year: m.year,
          effective: m.effectiveText })}
        rows={rows} rowKey={(r) => r.employeeId}
        searchText={(r) => `${r.name} ${r.departmentText}`}
        rowHref={(r) => hrefOf("people", r.employeeId)}
        segments={[
          { id: "all", label: t("swReports.shAll"), match: () => true },
          { id: "can", label: t("swReports.cpStCan"), match: (r) =>
            codeOf(r) === "can" },
          { id: "prop", label: t("swReports.cpStProposed"), match: (r) =>
            codeOf(r) === "proposed" },
          { id: "done", label: t("swReports.cpStSigned"), match: (r) =>
            codeOf(r) === "signed" },
          { id: "none", label: t("swReports.cpStNone"), match: (r) =>
            codeOf(r) === "none" },
        ]}
        columns={[
          { key: "who", label: t("swReports.shPerson"), render: (r) => (
            <span className={s.person}>
              <Avatar id={r.employeeId} name={r.name} size={32} />
              {maskText(r.name)}</span>) },
          { key: "rate", label: t("swReports.cpColRating"),
            render: (r) => r.ratingText },
          { key: "basic", label: t("swReports.cpColBasic"), end: true,
            render: (r) => <Money value={r.basic} size="sm" /> },
          { key: "guide", label: t("swReports.cpColGuideline"), render: (r) =>
            r.display.guideline },
          { key: "prop", label: t("swReports.cpColProposed"), end: true,
            render: (r) => {
              const n = r.signed?.steps ?? r.proposal?.steps ?? 0;
              return n === 0 ? <span className={s.muted}>
                {t("swReports.shNone")}</span>
                : <Money value={stepFils(m.step, n)} size="sm" />;
            } },
          { key: "st", label: t("swReports.shStatus"), render: (r) => (
            <StatusChip tone={toneOf(codeOf(r))} quiet>
              {statusOf(r)}</StatusChip>) },
        ]}
        empty={t("swReports.cpEmpty")}
        pdf={(shown): PdfDoc => ({ kind: "report", landscape: true,
          title: t("swReports.cpTitle"),
          subtitle: t("swReports.cpPdfSub", { year: m.year,
            effective: m.effectiveText }),
          sections: [{ table: { columns: [t("swReports.shPerson"),
            t("swReports.cpColRating"), t("swReports.cpColBasic"),
            t("swReports.cpColGuideline"), t("swReports.cpColProposed"),
            t("swReports.shStatus")],
          rows: shown.map((r) => {
            const n = r.signed?.steps ?? r.proposal?.steps ?? 0;
            return [r.name, r.ratingText, { fils: r.basic },
              r.display.guideline, n === 0 ? t("swReports.shNone")
                : { fils: stepFils(m.step, n) }, statusOf(r)];
          }), align: ["start", "start", "end", "start", "end", "start"] } },
          { heading: t("swReports.cpPools"), paragraphs: [maskText(m.basis)],
            table: { columns: [t("swReports.shDepartment"),
              t("swReports.cpColRated"), t("swReports.cpColPool")],
              rows: m.pools.map((x) => [x.departmentText, x.eligible,
                { fils: x.pool }]) } }] })}
        actions={<>{primary}<SheetToggle on={false}
          onChange={setSheet} /></>} />
      <div className={s.wrap}>
        <Card as="section" pad="md" labelledBy="cp-pools" informational>
        <SectionHeader level={2} id="cp-pools" title={t(
          "swReports.cpPoolsCaption", { step: money(m.step) })} />
        <div className={s.scroll} tabIndex={0} role="region"
          aria-label={t("swReports.cpPools")}>
        <table className={s.pools}>
          <thead>
            <tr>
              <th scope="col">{t("swReports.shDepartment")}</th>
              <th scope="col" data-end="true">
                {t("swReports.cpColRated")}</th>
              <th scope="col" data-end="true">
                {t("swReports.cpColPool")}</th>
              <th scope="col" data-end="true">
                {t("swReports.cpStProposed")}</th>
              <th scope="col" data-end="true">
                {t("swReports.cpColLeft")}</th>
            </tr>
          </thead>
          <tbody>
            {m.pools.map((p) => {
              const used = usedIn(p.departmentId) + rows.filter((r) =>
                r.departmentId === p.departmentId && r.signed !== null)
                .reduce((n, r) => n + r.signed!.steps, 0);
              return (
                <tr key={p.departmentId}>
                  <th scope="row">{p.departmentText}</th>
                  <td data-end="true">{p.eligible}</td>
                  <td data-end="true"><Money value={p.pool} size="sm" /></td>
                  <td data-end="true"><Money size="sm"
                    value={stepFils(m.step, used)} /></td>
                  <td data-end="true"><Money size="sm"
                    value={stepFils(m.step, p.poolSteps - used)} /></td>
                </tr>
              );
            })}
          </tbody>
        </table>
        </div>
        </Card>
        <p className={s.basis}>{maskText(m.basis)}</p>
      </div>
      {hasNotes && (
      <Card as="section" pad="md" className={s.block} container>
        <div className={s.notes}>
        {m.left.map((l) => (
          <p key={l.name} className={s.basis}>
            {t("swReports.cpNotInPlan", { name: l.name,
              reason: l.reason.toLowerCase() })}</p>
        ))}
        {state.planBatches.map((x) => (
          <p key={x.id} className={s.basis}>
            {t("swReports.cpBatch", { who: who(x.by),
              date: formatDate(x.on, lang), count: x.items.length })}
            <a href={hrefOf("pay-run", "revisions")}>
              {t("swReports.cpSeeRevisions")}</a>.
          </p>
        ))}
        {isHr && live.length > 0 && (
          <p className={s.basis}>
            {t("swReports.cpWaiting", { count: live.length,
              checker: mc.checker,
              total: plusOf(live, m.step, plus) })}
          </p>
        )}
        </div>
      </Card>
      )}
      {open && (
        <ApprovalForm key={Object.keys(state.planProposals).length} open
          title={t("swReports.cpPropose")} maker={mc.maker}
          checker={mc.checker} submitLabel={t("swReports.cpSend")}
          onClose={() => setOpen(false)} onSubmit={submit}
          fields={[
            { key: "person", label: t("swReports.shPerson"), kind: "select",
              required: true, initial: canPropose[0]?.employeeId ?? "",
              options: canPropose.map((r) => ({ value: r.employeeId,
                label: t("swReports.cpOption", { name: r.name,
                  count: r.allowedSteps }) })) },
            { key: "steps", label: t("swReports.cpStepsLabel",
              { step: money(m.step) }), kind: "select",
            required: true, initial: "1",
            help: t("swReports.cpHelp"),
            options: options.map((n) => ({ value: String(n),
              label: n === 0 ? t("swReports.shNone")
                : t("swReports.cpStepOption", { count: n,
                  amount: money(stepFils(m.step, n)) }) })) },
          ]} />
      )}
    </>
  );
}

function plusOf(live: { proposal: PlanProposal | null }[], step: Fils,
  plus: (f: Fils) => string): string {
  const n = live.reduce((a, r) => a + r.proposal!.steps, 0);
  return plus(stepFils(step, n));
}

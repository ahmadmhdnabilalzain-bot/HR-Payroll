import { monthlyFromOption, monthlyOptionValue } from "./amountPick";
import { useMemo, useRef } from "react";
import { Explainable } from "../../components/explain";
import {
  draftDetail,
  draftProblem,
  newDraft,
  EMPLOYER_NOTE,
  SANDBOX_NOT_SAVED,
  type SandboxDraft,
  type SandboxKind,
} from "../../demo/data/sandbox";
import { hrefOf } from "../../demo/route";
import type { SandboxDraftSpec } from "../../demo/sandbox-state";
import { useDemo } from "../../demo/state";
import { formatDate } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import type { MessageKey } from "../../i18n/t";
import { actorOf } from "../../setup/rules/actor";
import b from "../../ui/button.module.css";
import { useMaskText } from "../../ui/mask";
import { Money } from "../../ui/Money";
import { Card, SectionHeader } from "../../ui/kit";
import { PageHead, ReportPage, type Cell } from "../../ui/templates";
import { useListFlip } from "../../ui/templates/listEnter";
import m from "../../ui/templates/motion.module.css";
import { useToast } from "../../ui/Toast";
import { employerExplain, personExplain, totalEmployerExplain,
  totalExplain } from "./explain";
import { useSandbox } from "./load";
import s from "./sandbox.module.css";

const KINDS: { kind: SandboxKind; label: MessageKey }[] = [
  { kind: "housing-raise", label: "swPay.sbxHousing" },
  { kind: "new-allowance", label: "swPay.sbxTransport" },
  { kind: "overtime-rates", label: "swPay.sbxOvertime" },
];

/** The pay-structure sandbox (R41): a what-if, never the real run. */
export function Sandbox() {
  const { options, run } = useSandbox();
  const { data, state, dispatch } = useDemo();
  const { lang, t } = useLocale();
  const pageLede = (): string =>
    t("swPay.sbxLede", { notSaved: SANDBOX_NOT_SAVED() });
  const toast = useToast();
  const mask = useMaskText();
  const actor = actorOf(data, state);
  const draft: SandboxDraft | null = state.sandboxDraft;
  const problem = draft === null ? null : draftProblem(draft);
  const result = useMemo(() => draft === null || problem !== null ? null
    : run(draft), [draft, problem, run]);
  const detail = draft === null ? "" : draftDetail(draft);
  const saved = state.sandboxPlans.some((p) => p.title === detail);
  const pick = (d: SandboxDraft): void =>
    dispatch({ type: "sandbox-pick", draft: d });
  const preset = (k: SandboxKind): SandboxDraft => options.presets
    .find((p) => p.draft.kind === k)?.draft ?? newDraft(k);

  const save = (): void => {
    if (result === null || draft === null) return;
    dispatch({ type: "sandbox-save", plan: { title: detail,
      draft: draft as SandboxDraftSpec, people: result.rows.length,
      net: result.totals.net, gross: result.totals.gross,
      employerCost: result.totals.employerCost, by: actor.who,
      role: state.role, on: actor.on } });
    toast.show(t("swPay.sbxToastSaved"),
      () => dispatch({ type: "sandbox-unsave",
        id: `sandbox-plan-${state.nextSandbox}` }));
  };
  const discard = (): void => {
    if (draft === null) return;
    dispatch({ type: "sandbox-discard", draft: draft as SandboxDraftSpec });
    toast.show(t("swPay.sbxToastDiscard"),
      () => dispatch({ type: "sandbox-restore",
        draft: draft as SandboxDraftSpec }));
  };

  // A saved plan slides in, a taken-back one fades (listEnter.ts).
  const plansHost = useRef<HTMLDivElement>(null);
  useListFlip(plansHost, state.sandboxPlans.map((p) => p.id));
  const plans = (
    <Card variant="flat" as="section" labelledBy="sb-plans" className={s.plans}>
      <SectionHeader level={2} id="sb-plans"
        title={t("swPay.sbxPlans")} />
      <div className={m.host} ref={plansHost}>
      {state.sandboxPlans.length === 0 ? (
        <p className={s.muted}>{t("swPay.sbxNoneSaved")}</p>
      ) : (
        <ul className={s.planList}>
          {state.sandboxPlans.map((p) => (
            <li key={p.id} data-key={p.id}>
              <Card pad="none" container className={s.planCard}>
                <div>
                  <strong>{mask(p.title)}</strong>
                  <span className={s.muted}>
                    {t("swPay.sbxPlanLead", { count: p.people })}{" "}
                    <Money value={p.net} size="sm" tween={false} signed />
                    {t("swPay.sbxPlanTail", { by: p.by,
                      date: formatDate(p.on, lang) })}
                  </span>
                </div>
                <button type="button" className={`${b.btn} ${b.quiet}`}
                  onClick={() => {
                    dispatch({ type: "sandbox-unsave", id: p.id });
                    toast.show(t("swPay.sbxToastBack"));
                  }}>{t("swPay.shTakeBack")}</button>
              </Card>
            </li>
          ))}
        </ul>
      )}
      </div>
    </Card>
  );

  const picker = (
    <Card variant="flat" pad="md">
    <form className={s.picker} aria-label={t("swPay.sbxDraftChange")}
      onSubmit={(e) => e.preventDefault()}>
      {draft === null ? (
        <div className={s.presets} role="group"
          aria-label={t("swPay.sbxStartFrom")}>
          {options.presets.map((p) => (
            <button key={p.id} type="button" className={s.preset}
              onClick={() => pick(p.draft)}>{p.title}</button>
          ))}
        </div>
      ) : (
        <div className={s.fields}>
          <label className={s.field}><span>{t("swPay.sbxChange")}</span>
            <select value={draft.kind}
              onChange={(e) => pick(preset(e.target.value as SandboxKind))}>
              {KINDS.map((k) => (
                <option key={k.kind} value={k.kind}>{t(k.label)}</option>
              ))}
            </select></label>
          {draft.kind !== "overtime-rates" && (
            <label className={s.field}><span>{t("swPay.sbxGrade")}</span>
              <select value={draft.grade ?? ""}
                onChange={(e) => pick({ ...draft, grade:
                  e.target.value === "" ? null : Number(e.target.value) })}>
                <option value="">{t("swPay.holdEveryone")}</option>
                {options.grades.map((g) => (
                  <option key={g.grade} value={g.grade}>
                    {t("swPay.sbxGradeOpt", { text: g.text,
                      count: g.people })}</option>
                ))}
              </select></label>
          )}
          {draft.kind === "housing-raise" && (
            <label className={s.field}><span>{t("swPay.sbxRise")}</span>
              <select value={draft.percentBps} onChange={(e) =>
                pick({ ...draft, percentBps: Number(e.target.value) })}>
                {options.percents.map((x) => (
                  <option key={x.bps} value={x.bps}>{x.text}</option>
                ))}
              </select></label>
          )}
          {draft.kind === "new-allowance" && (
            <label className={s.field}>
              <span>{t("swPay.sbxAmountMonth")}</span>
              {/* The option value is the list position, never the
               * amount: the amount is money and must not sit in the DOM
               * as a value (Hide amounts masks all money). */}
              <select value={monthlyOptionValue(options.allowances,
                draft.monthly)} onChange={(e) => {
                const m = monthlyFromOption(options.allowances,
                  e.target.value);
                if (m !== null) pick({ ...draft, monthly: m });
              }}>
                {options.allowances.map((x, i) => (
                  <option key={String(x.monthly)} value={String(i)}>
                    {mask(x.text)}</option>
                ))}
              </select></label>
          )}
          {draft.kind === "overtime-rates" && (
            <>
              <label className={s.field}><span>{t("swPay.sbxDay")}</span>
                <select value={draft.dayBps} onChange={(e) =>
                  pick({ ...draft, dayBps: Number(e.target.value) })}>
                  {options.dayUplifts.map((x) => (
                    <option key={x.bps} value={x.bps}>{x.text}</option>
                  ))}
                </select></label>
              <label className={s.field}><span>{t("swPay.sbxNight")}</span>
                <select value={draft.nightBps} onChange={(e) =>
                  pick({ ...draft, nightBps: Number(e.target.value) })}>
                  {options.nightUplifts.map((x) => (
                    <option key={x.bps} value={x.bps}>{x.text}</option>
                  ))}
                </select></label>
            </>
          )}
        </div>
      )}
      {problem !== null && <p className={s.error} role="alert">{problem}</p>}
    </form>
    </Card>
  );

  if (draft === null || result === null) {
    return (
      <div className={s.page}>
        <PageHead title={t("swPay.sbxTitle")} lede={pageLede()}
          crumbs={[{ label: t("swPay.sbxCrumb"), href: hrefOf("pay-run") }]}
          actions={draft === null ? undefined : (
            <button type="button" className={`${b.btn} ${b.quiet}`}
              onClick={discard}>{t("swPay.sbxDiscard")}</button>)} />
        {picker}
        {draft === null && (
          <p className={s.muted}>{t("swPay.sbxPick")}</p>
        )}
        {plans}
      </div>
    );
  }

  const tot = result.totals;
  const rows: Cell[][] = result.rows.map((r) => [r.name, r.gradeText,
    { fils: r.difference.net, signed: true },
    { fils: r.difference.gross, signed: true },
    r.pensionNotComputed
      ? t("swPay.sbxPension", { cost: mask(r.display.employerCost) })
      : { fils: r.difference.employerCost, signed: true }]);
  const total: Cell[] = [t("swPay.sbxWhole", { n: result.rows.length,
    total: result.rows.length + result.unchanged }), "",
  { fils: tot.net, signed: true }, { fils: tot.gross, signed: true },
  { fils: tot.employerCost, signed: true }];
  const explain = (row: number, col: number) => {
    if (col !== 2 && col !== 4) return undefined;
    if (row === result.rows.length) {
      return col === 2 ? totalExplain(result, detail)
        : totalEmployerExplain(result, detail);
    }
    const r = result.rows[row]!;
    if (col === 4) return r.pensionNotComputed ? undefined
      : employerExplain(r, detail);
    return personExplain(r, detail);
  };

  return (
    <>
      <ReportPage id="sb-title" title={t("swPay.sbxTitle")}
        crumbs={[{ label: t("swPay.sbxCrumb"), href: hrefOf("pay-run") }]}
        period={`${detail}. ${SANDBOX_NOT_SAVED()} ${result.scopeText}. ` +
          result.summaryText}
        meta={picker}
        figure={{ label: t("swPay.sbxChangeNet"), value: (
          <Money value={tot.net} size="lg" tween={false} signed />),
        explanation: totalExplain(result, detail) }}
        columns={[{ label: t("swPay.shPerson") },
          { label: t("swPay.sbxGrade") },
          { label: t("swPay.shNetPay"), end: true },
          { label: t("swPay.shGrossPay"), end: true },
          { label: t("swPay.sbxEmployerCost"), end: true }]}
        rows={rows} total={total} explain={explain}
        csvName="pay-sandbox-draft-2026-10.csv"
        actions={(
          <>
            <button type="button" className={`${b.btn} ${b.quiet}`}
              onClick={discard}>{t("swPay.sbxDiscard")}</button>
            <button type="button" className={`${b.btn} ${b.primary}`}
              disabled={saved || result.rows.length === 0}
              onClick={save}>{t(saved ? "swPay.sbxSavedBtn"
                : "swPay.sbxSaveBtn")}</button>
          </>
        )}
        note={t("swPay.sbxNote", { net: mask(result.display.runNet),
          note: EMPLOYER_NOTE })} />
      <div className={s.below}>
        {plans}
        <span className="visually-hidden" aria-live="polite">
          {saved ? t("swPay.sbxSavedLive") : ""}</span>
      </div>
    </>
  );
}

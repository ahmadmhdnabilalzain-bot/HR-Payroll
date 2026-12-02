import { useState } from "react";
import { hrefOf } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { formatDate } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import type { MessageKey, T } from "../../i18n/t";
import { useCellMoney } from "../../pay/gate/cell-money";
import b from "../../ui/button.module.css";
import {
  Card, type KitTone, SectionHeader, StatusChip,
} from "../../ui/kit";
import { Money } from "../../ui/Money";
import { amountsHidden, maskMoney } from "../../ui/mask";
import { KeyValues, ReportPage } from "../../ui/templates";
import { useToast } from "../../ui/Toast";
import { actorOf } from "../rules/actor";
import { useRuleChange } from "./load";
import s from "./rule-change.module.css";
import {
  stageOf,
  type RuleChangeStage,
  type RuleChangeStep,
  type RuleChangeVerdict,
} from "./state";

const VERDICT: Record<RuleChangeVerdict, MessageKey> = {
  plan: "swSetup.rcVerdictPlan",
  hold: "swSetup.rcVerdictHold",
};

function StageWord(p: { stage: RuleChangeStage; t: T }) {
  const { t } = p;
  const k = p.stage.kind;
  const mark = k === "planned" ? "done" : k === "held" ? "held" : "waiting";
  const tone: KitTone = k === "planned" ? "positive"
    : k === "held" ? "neutral" : "attention";
  const word = k === "waiting-hr" ? t("swSetup.rcWaitHr")
    : k === "waiting-gm" ? t("swSetup.rcWaitGm")
      : k === "held" ? t("swSetup.rcVerdictHold")
        : t("swSetup.rcVerdictPlan");
  return (
    <span data-tone={mark}>
      <StatusChip tone={tone}>{word}</StatusChip>
    </span>
  );
}

/**
 * S09: before a rule pack update applies, who it changes and by how
 * much in the next run, worked out by the engine; the notice to send;
 * HR then the General manager decide to plan it or hold it.
 */
export function RuleChange() {
  const { preview: r } = useRuleChange();
  const { data, state, dispatch } = useDemo();
  const { lang, t } = useLocale();
  const toast = useToast();
  const { m, signed } = useCellMoney();
  const [who, setWho] = useState(r.rows[0]?.employeeId ?? "");
  const ch = r.change;
  const actor = actorOf(data, state);
  const steps = state.ruleChangeSteps.filter((x) => x.changeId === ch.id);
  const stage = stageOf(steps, ch.id);
  const last = steps[steps.length - 1];
  const myTurn = (stage.kind === "waiting-hr" && state.role === "hr") ||
    (stage.kind === "waiting-gm" && state.role === "gm");
  const canUndo = last !== undefined && last.role === state.role;
  const hide = (text: string): string =>
    amountsHidden(state) ? maskMoney(text) : text;

  const decide = (verdict: RuleChangeVerdict): void => {
    const step: RuleChangeStep = { changeId: ch.id, verdict,
      who: actor.who, title: actor.role, role: state.role, on: actor.on };
    dispatch({ type: "rule-change-step", step });
    toast.show(t("swSetup.rcToast", { verdict: t(VERDICT[verdict]),
      title: ch.title }), () =>
      dispatch({ type: "rule-change-undo", changeId: ch.id }));
  };
  const undo = (): void => {
    dispatch({ type: "rule-change-undo", changeId: ch.id });
    toast.show(t("swSetup.rcUndone"));
  };

  const rows = [...r.rows.map((x) => [x.name, x.department,
    x.overtimeText, m(x.beforeNet), m(x.afterNet), signed(x.difference)]),
  [t("swSetup.rcWholeRun"),
    t("swSetup.rcPeopleN", { count: r.checked }), "", m(r.totals.beforeNet),
    m(r.totals.afterNet), signed(r.totals.difference)]];
  const person = r.rows.find((x) => x.employeeId === who) ?? r.rows[0];
  const ruleHref = (key: string): string =>
    hrefOf("setup", "rules", "packs", `${ch.packId}:${key}`);
  const nextStep = stage.kind === "waiting-hr"
    ? t("swSetup.rcNextHr", { hr: r.deciders.hr.name,
      gm: r.deciders.gm.name })
    : stage.kind === "waiting-gm"
      ? t("swSetup.rcNextGm", { gm: r.deciders.gm.name })
      : stage.kind === "planned"
        ? t("swSetup.rcNextPlanned", { run: ch.nextRun })
        : t("swSetup.rcNextHeld");

  return (
    <>
      <ReportPage framed title={t("swSetup.rcTitle")}
        period={t("swSetup.rcPeriod", { title: ch.title, label: ch.label,
          run: ch.nextRun, summary: r.summaryText })}
        figure={{ label: t("swSetup.rcFigure"), value: (
          <Money value={r.totals.difference} size="lg" tween={false}
            signed />) }}
        columns={[{ label: t("swSetup.shPerson") },
          { label: t("swSetup.rcColDept") },
          { label: t("swSetup.rcColOvertime") },
          { label: t("swSetup.rcColBefore"), end: true },
          { label: t("swSetup.rcColAfter"), end: true },
          { label: t("swSetup.parColDiff"), end: true }]}
        rows={rows} csvName="rule-change-preview-hypothetical-2026-11.csv"
        note={t("swSetup.rcNote", { basis: ch.basisText,
          unchanged: r.unchanged,
          cost: signed(r.totals.employerCostDifference) })} />
      <div className={s.more}>
        <Card as="section" labelledBy="rc-decide" pad="md" container
          className={s.panel}>
          <SectionHeader id="rc-decide" title={t("swSetup.rcDecision")} />
          <p><StageWord stage={stage} t={t} /></p>
          <p className={s.muted}>{nextStep}</p>
          {steps.length > 0 && (
            <ol className={s.steps} aria-label={t("swSetup.rcDecisionsSoFar")}>
              {steps.map((x, i) => (
                <li key={i}>
                  <span>{t(VERDICT[x.verdict])}<small>{x.who}, {x.title}
                  </small></span>
                  <span className={s.when}>{formatDate(x.on, lang)}</span>
                </li>
              ))}
            </ol>
          )}
          <div className={s.actions}>
            {myTurn && (
              <>
                <button type="button" className={`${b.btn} ${b.primary}`}
                  onClick={() => decide("plan")}>
                  {t("swSetup.rcPlan")}</button>
                <button type="button" className={`${b.btn} ${b.secondary}`}
                  onClick={() => decide("hold")}>
                  {t("swSetup.rcHold")}</button>
              </>
            )}
            {canUndo && (
              <button type="button" className={`${b.btn} ${b.quiet}`}
                onClick={undo}>{t("swSetup.rcUndoMine")}</button>
            )}
          </div>
          {!myTurn && !canUndo && stage.kind.startsWith("waiting") && (
            <p className={s.muted}>{stage.kind === "waiting-hr"
              ? t("swSetup.rcReadHr") : t("swSetup.rcReadGm")}</p>
          )}
        </Card>

        <Card as="section" labelledBy="rc-change" pad="md" container
          className={s.panel}>
          <SectionHeader id="rc-change" title={t("swSetup.rcTheChange")} />
          <Card variant="flat" informational pad="sm" className={s.flag}>
            {ch.label}
          </Card>
          <div className={s.kvWrap}>
          <KeyValues items={[
            ...ch.values.map((v) => ({ label: v.label, value: (
              <a className={s.link} href={ruleHref(v.key)}>
                {t("swSetup.rcFromTo", { from: v.fromText,
                  to: v.toText })}</a>) })),
            { label: t("swSetup.rcRules"), value: ch.packName },
            { label: t("swSetup.rcApplyFrom"), value:
              formatDate(ch.effectiveFrom.iso, lang) },
            { label: t("swSetup.rcRaised"),
              value: formatDate(ch.proposedOn.iso, lang) },
          ]} />
          </div>
          <a className={`${b.btn} ${b.quiet}`}
            href={hrefOf("setup", "rules", "packs")}>
            {t("swSetup.shRules")}</a>
          <div className={s.foot}>
            <span>{t("swSetup.shSource")}</span>
            <span>{hide(ch.sourceText)}</span>
          </div>
        </Card>

        <Card as="section" labelledBy="rc-notice" pad="md" container
          className={s.panel}>
          <SectionHeader id="rc-notice" title={t("swSetup.rcNoticeTitle")} />
          {person === undefined ? (
            <p>{t("swSetup.rcNoNotice")}</p>
          ) : (
            <>
              <div className={s.people} role="group"
                aria-label={t("swSetup.rcWhose")}>
                {r.rows.map((x) => (
                  <button key={x.employeeId} type="button"
                    className={s.person}
                    aria-pressed={x.employeeId === person.employeeId}
                    onClick={() => setWho(x.employeeId)}>{x.name}</button>
                ))}
              </div>
              <p className={s.subject}><span>{t("swSetup.rcSubject")}</span>
                {r.noticeSubject}</p>
              <p className={s.subject}><span>{t("swSetup.rcFrom")}</span>
                {t("swSetup.rcFromLine", { name: r.noticeFrom.name,
                  title: r.noticeFrom.title })}</p>
              <Card variant="flat" informational pad="md"
                className={s.letter}>{hide(person.notice)}</Card>
              <p className={s.muted}>
                {stage.kind === "planned"
                  ? t("swSetup.rcReady", { count: r.rows.length,
                    run: ch.nextRun })
                  : t("swSetup.rcNotSent")}</p>
            </>
          )}
        </Card>
      </div>
    </>
  );
}

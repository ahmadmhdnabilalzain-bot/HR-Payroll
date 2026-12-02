import { useState } from "react";
import { useGoesIntoText } from "../../hrflags/GoesInto";
import { Explainable } from "../../components/explain";
import {
  bonusIdFor,
  bonusStatus,
  inLiveRun,
  type BonusRun,
} from "../../demo/bonus-state";
import { hrefOf } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { formatDate } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import b from "../../ui/button.module.css";
import { Money } from "../../ui/Money";
import { Card } from "../../ui/kit";
import { type PdfDoc } from "../../pdf";
import { DownloadDoc } from "../../ui/DownloadDoc";
import { useToast } from "../../ui/Toast";
import {
  ApprovalForm,
  FilterList,
  PageFoot,
  PageHead,
  RecordTabs,
  type FormValues,
} from "../../ui/templates";
import { NotFound, useMakerChecker } from "../parts";
import { DeclineControl } from "../../ui/decline/DeclineControl";
import { DeclineReason } from "../../ui/decline/DeclineReason";
import { RowDeclineDecision } from "../RowDeclineDecision";
import { SendNotice } from "../notice/SendNotice";
import { BONUS_WORD, BonusState } from "./bonus-parts";
import { PayoutMeter } from "./Meters";
import { NameLink, VarList, VarRow, varStyles as vs } from "./rows";
import { useVariableSource } from "./load";
import s from "../pay.module.css";

const LIST = hrefOf("pay-run", "bonus");

/** Send, sign off or decline a run on its list row (24ap). */
function RowAct(p: { r: BonusRun }) {
  const { data, state, dispatch } = useDemo();
  const { t } = useLocale();
  const toast = useToast();
  const mc = useMakerChecker();
  const goes = useGoesIntoText();
  const st = bonusStatus(p.r);
  const stamp = { by: mc.makerId, role: state.role, on: mc.today };
  if (st === "draft") {
    return state.role !== "hr" ? null : (
      <button type="button" className={`${b.btn} ${b.secondary}`}
        onClick={() => {
          dispatch({ type: "bonus-send", id: p.r.id, stamp });
          toast.show(t("swPay.bonSentGoes", { who: mc.checker, goes }), () =>
            dispatch({ type: "bonus-unsend", id: p.r.id }));
        }}>{t("payfx.bonusSend")}</button>
    );
  }
  const sign = (): void => {
    dispatch({ type: "bonus-decide", id: p.r.id,
      decision: { ...stamp, verdict: "signed" } });
    toast.show(t("swPay.partsSignedOff"), () =>
      dispatch({ type: "bonus-undecide", id: p.r.id }));
  };
  const decline = (reason: string): void => {
    dispatch({ type: "bonus-decide", id: p.r.id,
      decision: { ...stamp, verdict: "declined", reason } });
    toast.show(t("swPay.partsDeclined"), () =>
      dispatch({ type: "bonus-undecide", id: p.r.id }));
  };
  return (
    <RowDeclineDecision open={st === "waiting"} mine={state.role === "gm"}
      waitingFor={data.employee(mc.checkerId).name.en}
      yes={{ label: t("payfx.bonusSignOff"), run: sign }}
      decline={{ label: t("payfx.bonusDecline"),
        submit: t("paydecline.submit"), title: t("paydecline.bonusTitle"),
        onDecline: decline }}
      undo={state.role === "gm" ? () => dispatch({ type: "bonus-undecide",
        id: p.r.id }) : undefined} />
  );
}

/** R13: bonus runs, newest first; HR prepares one with the form. */
export function BonusRuns() {
  const v = useVariableSource();
  const { t } = useLocale();
  const { state } = useDemo();
  const [open, setOpen] = useState(false);
  const runs = state.bonusRuns;
  const prepare = state.role === "hr" ? (
    <button type="button" className={`${b.btn} ${b.primary}`}
      onClick={() => setOpen(true)}>
      {t("swPay.bonNew")}</button>
  ) : null;
  if (runs.length === 0) {
    return (
      <>
        <div className={s.page}>
          <PageHead title={t("swPay.shBonusRuns")} lede={t("swPay.bonLede")} />
          <Card variant="flat" pad="none" className={vs.empty}>
            <p>{state.role === "hr"
              ? t("swPay.bonNonePrepare", { label: v.bonus.label })
              : t("swPay.bonNoneHr")}
            </p>
            {prepare}
            <details className={vs.how}>
              <summary>{t("swPay.bonHow")}</summary>
              <p>{v.bonus.basis}</p>
            </details>
          </Card>
          <PageFoot />
        </div>
        {open && <NewBonus onClose={() => setOpen(false)} />}
      </>
    );
  }
  return (
    <>
      <FilterList title={t("swPay.shBonusRuns")} lede={t("swPay.bonLede")}
        rows={runs} rowKey={(r) => r.id} searchText={(r) => r.label}
        rowHref={(r) => hrefOf("pay-run", "bonus", r.id)}
        rowActions={(r) => <RowAct r={r} />}
        segments={[
          { id: "all", label: t("swPay.shAll"), match: () => true },
          { id: "draft", label: t("swPay.bonWordDraft"), match: (r) =>
            bonusStatus(r) === "draft" },
          { id: "wait", label: t("swPay.shWaiting"), match: (r) =>
            bonusStatus(r) === "waiting" },
          { id: "done", label: t("swPay.partsSignedOff"), match: (r) =>
            bonusStatus(r) === "signed" },
        ]}
        columns={[
          { key: "n", label: t("swPay.bonColRun"), render: (r) => r.label },
          { key: "p", label: t("swPay.runPeople"), end: true, render: (r) =>
            <span className="tabular">{r.totals.count}</span> },
          { key: "g", label: runs.every((r) => r.totals.net ===
            r.totals.gross) ? t("swPay.bonColBonus") : t("swPay.shGross"),
            end: true, render: (r) =>
            <Money value={r.totals.gross} size="sm" /> },
          ...(runs.every((r) => r.totals.net === r.totals.gross) ? [] : [
            { key: "net", label: t("swPay.runNet"), end: true,
              render: (r: BonusRun) =>
              <Money value={r.totals.net} size="sm" /> }]),
          { key: "st", label: t("swPay.shStatus"), render: (r) =>
            <BonusState run={r} /> },
        ]}
        empty={state.role === "hr"
          ? t("swPay.bonEmptyHr") : t("swPay.bonNoneHr")}
        emptyAction={prepare}
        actions={runs.length > 0 ? prepare : undefined} />
      {open && <NewBonus onClose={() => setOpen(false)} />}
    </>
  );
}

/** FA: choose who is in the run; the figures come from the engine. */
function NewBonus(p: { onClose(): void }) {
  const v = useVariableSource();
  const { t } = useLocale();
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const mc = useMakerChecker();
  const plan = v.bonus;
  const taken = inLiveRun(state, plan.id);
  const submit = (f: FormValues): string | null => {
    const scope = f["scope"] === "top" ? "top" : "all";
    const ids = plan.rows.filter((r) => (scope === "all" ||
      r.rating === 5) && !taken.has(r.employeeId))
      .map((r) => r.employeeId);
    if (ids.length === 0) {
      return t("swPay.bonAlready");
    }
    const tot = v.totalsOf(ids);
    const id = bonusIdFor(state);
    dispatch({ type: "bonus-new", draft: { planId: plan.id,
      label: plan.label, scope, ids, created: { by: mc.makerId,
        role: state.role, on: mc.today },
      totals: { count: tot.count, gross: tot.gross, net: tot.net } } });
    toast.show(t("swPay.bonPrepared", { label: plan.label,
      name: data.employee(mc.checkerId).name.en }), () =>
      dispatch({ type: "bonus-remove", id }));
    return null;
  };
  return (
    <ApprovalForm open title={t("swPay.bonNew")} maker={mc.maker}
      checker={mc.checker} submitLabel={t("swPay.bonPrepare")}
      onClose={p.onClose} onSubmit={submit}
      fields={[
        { key: "scope", label: plan.label, kind: "select", required: true,
          initial: "all", help: t("swPay.bonScopeHelp"),
          options: plan.scopes.map((x) => ({ value: x.id,
            label: x.label })) },
      ]} />
  );
}

export function BonusRecord(p: { id: string }) {
  const { t } = useLocale();
  const { state } = useDemo();
  const run = state.bonusRuns.find((r) => r.id === p.id);
  if (run === undefined) {
    return <NotFound what={t("swPay.bonNoun")}
      back={{ label: t("swPay.shBonusRuns"), href: LIST }} />;
  }
  return <Run run={run} />;
}

function Run(p: { run: BonusRun }) {
  const r = p.run;
  const v = useVariableSource();
  const { lang, t } = useLocale();
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const mc = useMakerChecker();
  const st = bonusStatus(r);
  const rows = v.bonus.rows.filter((x) => r.ids.includes(x.employeeId));
  const name = (id: string): string => data.employee(id).name.en;
  const stamp = { by: mc.makerId, role: state.role, on: mc.today };
  const undo = (text: string, back: () => void): void =>
    toast.show(text, back);
  const send = (): void => {
    dispatch({ type: "bonus-send", id: r.id, stamp });
    undo(t("swPay.bonSent", { who: mc.checker }), () =>
      dispatch({ type: "bonus-unsend", id: r.id }));
  };
  const sign = (): void => {
    dispatch({ type: "bonus-decide", id: r.id,
      decision: { ...stamp, verdict: "signed" } });
    undo(t("swPay.bonToastSigned"),
      () => dispatch({ type: "bonus-undecide", id: r.id }));
  };
  const decline = (reason: string): void => {
    dispatch({ type: "bonus-decide", id: r.id,
      decision: { ...stamp, verdict: "declined", reason } });
    undo(t("swPay.bonToastDeclined"),
      () => dispatch({ type: "bonus-undecide", id: r.id }));
  };
  const isHr = state.role === "hr";
  const isGm = state.role === "gm";
  const actions = (
    <>
      {st === "draft" && isHr && (
        <>
          <button type="button" className={`${b.btn} ${b.primary}`}
            onClick={send}>{t("payfx.bonusSend")}</button>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={() => {
              dispatch({ type: "bonus-remove", id: r.id });
              location.hash = LIST;
            }}>{t("swPay.bonRemove")}</button>
        </>
      )}
      {st === "waiting" && isGm && (
        <>
          <button type="button" className={`${b.btn} ${b.primary}`}
            onClick={sign}>
            {t("swPay.partsSignOff")}</button>
          <DeclineControl label={t("swPay.partsDecline")}
            className={`${b.btn} ${b.secondary}`}
            title={t("paydecline.bonusTitle")}
            submitLabel={t("paydecline.submit")} onDecline={decline} />
        </>
      )}
      {st === "waiting" && isHr && (
        <button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={() => dispatch({ type: "bonus-unsend", id: r.id })}>
          {t("swPay.shTakeBack")}</button>
      )}
      <SendNotice kind="bonus" subject={r.label}
        href={hrefOf("pay-run", "bonus", r.id)} />
      <DownloadDoc menu={false} doc={(): PdfDoc => ({ kind: "statement",
        title: t("swPay.bonPdfTitle", { label: r.label }),
        subtitle: t("swPay.bonPdfSub", { status: t(BONUS_WORD[st]),
          date: v.bonus.payDateText }),
        meta: [[t("swPay.runPeople"), r.totals.count]],
        sections: [{ kvs: [[t("swPay.bonGross"), { fils: r.totals.gross }],
          [t("swPay.bonNet"), { fils: r.totals.net }]] },
        { heading: t("swPay.bonPeopleRun"), table: { columns: [
          t("swPay.shPerson"), t("swPay.bonJob"), t("swPay.bonRating"),
          t("swPay.bonRate"), t("swPay.bonColBonus"),
          t("swPay.shDeductions"), t("swPay.runNet")],
        rows: rows.map((x) => [x.name, x.jobText, x.rating, x.display.rate,
          { fils: x.bonus }, { fils: x.deductions }, { fils: x.net }]),
        total: [t("swPay.bonTotal"), "", "", "",
          { fils: r.totals.gross }, "",
          { fils: r.totals.net }] } },
        { paragraphs: [v.bonus.notComputed] },
        { heading: t("swPay.bonHistory"),
          kvs: history.map((h): [string, string] =>
            [h.what, h.when]) }] })} />
      {(st === "signed" || st === "declined") && isGm && (
        <button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={() => dispatch({ type: "bonus-undecide", id: r.id })}>
          {t("swPay.bonTakeBackDecision")}</button>
      )}
    </>
  );
  const next = st === "draft"
    ? (isHr ? t("swPay.bonNextDraftHr", { who: mc.checker })
      : t("swPay.bonNextDraft"))
    : st === "waiting" ? (isGm ? t("swPay.bonNextWaitGm")
      : t("swPay.bonNextWait", { who: mc.checker }))
      : st === "signed" ? t("swPay.bonNextSigned",
        { date: v.bonus.payDateText })
        : t("swPay.bonNextDeclined");
  const reason = r.decision?.verdict === "declined"
    ? r.decision.reason : null;
  const history = [
    { when: formatDate(r.created.on, lang), what: t("swPay.bonHistPrepared",
      { name: name(r.created.by) }) },
    ...(r.sent === null ? [] : [{ when: formatDate(r.sent.on, lang),
      what: t("swPay.bonHistSent", { name: name(r.sent.by) }) }]),
    ...(r.decision === null ? [] : [{ when: formatDate(r.decision.on, lang),
      what: t(r.decision.verdict === "signed" ? "swPay.bonHistSigned"
        : "swPay.bonHistDeclined", { name: name(r.decision.by) }) }]),
  ];
  const ids = rows.map((x) => x.employeeId);
  const same = r.totals.net === r.totals.gross;
  const eligible = v.totalsOf(v.bonus.rows.map((x) => x.employeeId));
  const gross = (
    <Explainable explanation={v.runGross(ids)}>
      <Money value={r.totals.gross} size="lg" /></Explainable>);
  const people = (
    <div className={s.stack}>
      <PayoutMeter selected={r.totals.gross} eligible={eligible.gross}
        figure={gross} text={t(r.totals.gross === eligible.gross
          ? "swPay.bonMeterAll" : "swPay.bonMeter", { count: r.totals.count,
          eligible: eligible.count, gross: eligible.display.gross })} />
      <VarList label={t("swPay.bonPeopleRun")}>
        {rows.map((x) => (
          <VarRow key={x.employeeId}
            avatar={{ id: x.employeeId, name: x.name }}
            title={<NameLink href={hrefOf("people", x.employeeId)}>
              {x.name}</NameLink>}
            note={t("swPay.bonRowNote", { job: x.jobText, rating: x.rating,
              rate: x.display.rate })}
            end={<Explainable explanation={v.bonusAmount(x)}>
              <Money value={x.bonus} size="sm" /></Explainable>} />
        ))}
      </VarList>
      {same && <p className={s.muted}>{t("swPay.bonNoDeductions")}</p>}
      <details className={vs.how}>
        <summary>{t("swPay.bonHow")}</summary>
        <p>{v.bonus.basis}</p>
        <p>{v.bonus.notComputed}</p>
      </details>
    </div>
  );
  return (
    <RecordTabs title={r.label}
      lede={t("swPay.bonRecLede", { count: r.totals.count,
        date: v.bonus.payDateText })}
      back={{ label: t("swPay.shBonusRuns"), href: LIST }}
      status={{ word: t(BONUS_WORD[st]), tone: st === "signed" ? "done"
        : st === "waiting" ? "warn" : "neutral" }}
      stats={[
        same ? { label: t("swPay.bonToPay"), value: (
          <>
            <Explainable explanation={v.runNet(ids)}>
              <Money value={r.totals.net} size="lg" /></Explainable>
            <small className={vs.under}>{t("swPay.bonNoDed")}</small>
          </>) }
          : { label: t("swPay.bonGross"), value: gross },
        ...(same ? [] : [{ label: t("swPay.bonNet"), value: (
          <Explainable explanation={v.runNet(ids)}>
            <Money value={r.totals.net} size="lg" /></Explainable>) }]),
        { label: t("swPay.runPeople"), value: String(r.totals.count) },
      ]}
      next={next} history={history}
      actions={<>{actions}<DeclineReason reason={reason}
        className={s.muted} /></>}
      tabs={[
        { id: "people", label: t("swPay.bonPeopleN", { count: rows.length }),
          render: () => people },
        ...(same ? [] : [{ id: "slips", label: t("swPay.bonNetAfter"),
          render: () => (
            <>
              <p className={s.muted}>{v.bonus.notComputed}</p>
              <VarList label={t("swPay.bonNetAfter")}>
                {rows.map((x) => (
                  <VarRow key={x.employeeId} title={x.name}
                    avatar={{ id: x.employeeId, name: x.name }}
                    note={<>{t("swPay.bonDedTaken")}{" "}
                      <Money value={x.deductions} size="sm" /></>}
                    end={<Explainable explanation={v.bonusNet(x)}>
                      <Money value={x.net} size="sm" /></Explainable>} />
                ))}
              </VarList>
            </>) }]),
      ]} />
  );
}

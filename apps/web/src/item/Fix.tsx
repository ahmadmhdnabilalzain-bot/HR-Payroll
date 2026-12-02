import { useRef, useState } from "react";
import { decideAction, mayDecide, undoAction, verdictOf }
  from "../demo/approvals";
import type { GovStatus } from "../demo/data/expiry-types";
import { reasonOf } from "../demo/decline-reason";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import type { MessageKey } from "../i18n/t";
import { ui } from "../kernel/ui";
import { personFor } from "../demo/time-off";
import { IbanForm } from "../home/IbanForm";
import { useIbanFlight } from "../home/useIbanFlight";
import { useSaveIban } from "../home/useSaveIban";
import { DoneButton } from "../ops/TaskParts";
import { RowAction } from "../people/expiry/Expiring";
import { RowDecision } from "../ui/templates/RowDecision";
import { DeclineControl } from "../ui/decline/DeclineControl";
import { DeclineReason } from "../ui/decline/DeclineReason";
import b from "../ui/button.module.css";
import { useToast } from "../ui/Toast";
import type { Fix, ItemModel } from "./types";
import { nameOf } from "./util";
import s from "./item.module.css";

/**
 * The fix, in place. Each kind reuses what the rest of the product
 * already does (the bank form, the decision buttons, the renewal, the
 * task's Done), so there is one rule for each and no second copy.
 */
export function FixPanel(p: { m: ItemModel }) {
  const { state } = useDemo();
  const { t } = useLocale();
  const f = p.m.fix;
  if (state.readOnly) return <p className={s.quiet}>
    {t("swMisc.itemReadOnly")}</p>;
  switch (f.kind) {
    case "iban": return <IbanFix m={p.m} f={f} />;
    case "tap": return <TapFix f={f} />;
    case "decide": return <DecideFix f={f} />;
    case "renew": return <div className={s.row}><RowAction row={f.row} />
    </div>;
    case "gov": return <GovFix f={f} />;
    case "check": return <CheckFix f={f} />;
    case "task": return <div className={s.row}><DoneButton task={f.task} />
    </div>;
    case "steps": return null;
    // A module's own kind: its panel is in its `module.ui.tsx`.
    default: return ui().fixes()[f.kind]?.(f as never) ?? null;
  }
}

function IbanFix(p: { m: ItemModel; f: Extract<Fix, { kind: "iban" }> }) {
  const { data, state } = useDemo();
  const { t } = useLocale();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const save = useSaveIban();
  const flight = useIbanFlight();
  const id = p.f.issue.employeeId ?? "";
  if (p.m.state === "done") return <p>{t("swMisc.itemIbanSaved")}</p>;
  if (state.role !== "hr") return <p className={s.quiet}>
    {t("swMisc.itemHrEntersBank")}</p>;
  if (!open) {
    return <div className={s.row}><button type="button"
      className={`${b.btn} ${b.primary}`} onClick={() => setOpen(true)}>
      {t("swMisc.itemEnterBank")}</button></div>;
  }
  return (
    <div ref={box}>
      <IbanForm employeeId={id} name={nameOf(data, id)}
        onCancel={() => setOpen(false)} onSave={(value) => flight({
          from: box.current?.querySelector("input") ?? null, id, value,
          finish: () => save(id, value) })} />
    </div>
  );
}

function TapFix(p: { f: Extract<Fix, { kind: "tap" }> }) {
  const { state, dispatch } = useDemo();
  const toast = useToast();
  const { t } = useLocale();
  const i = p.f.issue;
  const done = state.resolved[i.id] !== undefined;
  if (state.role !== "hr") return <p className={s.quiet}>
    {t("swMisc.itemHrStep")}</p>;
  const word = t(p.f.how === "reviewed" ? "swMisc.itemMarkReviewed"
    : "swMisc.itemStartRenewal");
  return (
    <div className={s.row}>
      {done ? (
        <button type="button" className={`${b.btn} ${b.quiet}`}
          onClick={() => dispatch({ type: "reopen", id: i.id })}>
          {t("swMisc.itemTakeBack")}</button>
      ) : (
        <button type="button" className={`${b.btn} ${b.primary}`}
          onClick={() => {
            dispatch({ type: "resolve", id: i.id, how: p.f.how });
            toast.show(t(p.f.how === "reviewed"
              ? "swMisc.itemMarkedReviewed" : "swMisc.itemRenewalStarted"),
            () => dispatch({ type: "reopen", id: i.id }));
          }}>{word}</button>
      )}
    </div>
  );
}

function DecideFix(p: { f: Extract<Fix, { kind: "decide" }> }) {
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const { t, lang } = useLocale();
  const a = p.f.approval;
  const v = verdictOf(state, a);
  const mine = !state.readOnly && mayDecide(data, state.role, a);
  const made = personFor(data, state.role) === a.checkerId;
  const notify = (verdict: "approve" | "decline"): void => {
    toast.show(verdict === "approve" ? t("swMisc.itemSignedOff")
      : t("swMisc.itemDeclined"),
      () => dispatch(undoAction(a)));
  };
  const approve = (): void => {
    dispatch(decideAction(data, state.role, a, { verdict: "approve" }));
    notify("approve");
  };
  // A decline asks why first (DeclineControl); the reason is kept.
  const declineWith = (reason: string): void => {
    dispatch(decideAction(data, state.role, a, { verdict: "decline",
      reason }));
    notify("decline");
  };
  return (
    <div className={s.row}>
      {v === undefined && mine && (
        <DeclineControl label={t("swMisc.itemDecline")}
          className={`${b.btn} ${b.secondary}`}
          title={t("swMisc.itemDeclineTitle", { title: a.title[lang] })}
          submitLabel={t("swMisc.itemDecline")} onDecline={declineWith} />
      )}
      <RowDecision open={v === undefined} mine={mine}
        waitingFor={nameOf(data, a.checkerId)}
        yes={{ label: a.kind === "leave" ? t("swMisc.itemBook")
          : t("swMisc.itemSignOff"),
          run: approve }}
        undo={made ? () => dispatch(undoAction(a)) : undefined} />
      {v === "decline" && (
        <DeclineReason reason={reasonOf(state.declineReasons, a.id)} />
      )}
    </div>
  );
}

const NEXT: Partial<Record<GovStatus, [GovStatus, MessageKey]>> = {
  new: ["in-progress", "swMisc.itemMarkInProgress"],
  "in-progress": ["replied", "swMisc.itemMarkReplied"],
  replied: ["closed", "swMisc.itemCloseIt"],
};

function GovFix(p: { f: Extract<Fix, { kind: "gov" }> }) {
  const { state, dispatch } = useDemo();
  const toast = useToast();
  const { t } = useLocale();
  const l = p.f.letter;
  const next = NEXT[l.status];
  if (state.role !== "hr" || next === undefined) {
    return state.role === "hr" ? null : <p className={s.quiet}>
      {t("swMisc.itemHrLetter")}</p>;
  }
  return (
    <div className={s.row}>
      <button type="button" className={`${b.btn} ${b.primary}`}
        onClick={() => {
          dispatch({ type: "gov-status", id: l.id, status: next[0] });
          toast.show(t("swMisc.itemDone", { action: t(next[1]) }), () =>
            dispatch({
            type: "gov-status", id: l.id, status: null }));
        }}>{t(next[1])}</button>
    </div>
  );
}

function CheckFix(p: { f: Extract<Fix, { kind: "check" }> }) {
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const { t } = useLocale();
  const { id, personId } = p.f;
  const mark = state.checkMarks[id];
  if (state.role !== "hr" && state.role !== "gm") return null;
  const set = (m: "reviewed" | "expected") => (): void => {
    dispatch({ type: "check-mark", id, employeeId: personId, note: {
      mark: m, by: personFor(data, state.role), role: state.role,
      on: data.people.asOf } });
    toast.show(t(m === "reviewed" ? "swMisc.itemMarkedReviewed"
      : "swMisc.itemMarkedExpected"), () => dispatch({ type: "check-unmark", id,
      employeeId: personId }));
  };
  return (
    <div className={s.row}>
      {mark !== undefined ? (
        <button type="button" className={`${b.btn} ${b.quiet}`}
          onClick={() => dispatch({ type: "check-unmark", id,
            employeeId: personId })}>
            {t("swMisc.itemTakeMarkBack")}</button>
      ) : (
        <>
          <button type="button" className={`${b.btn} ${b.primary}`}
            onClick={set("reviewed")}>
            {t("swMisc.itemMarkReviewed")}</button>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={set("expected")}>
            {t("swMisc.itemMarkExpected")}</button>
        </>
      )}
    </div>
  );
}

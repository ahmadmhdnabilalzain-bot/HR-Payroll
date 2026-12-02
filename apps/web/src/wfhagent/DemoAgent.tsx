import { useState } from "react";
import {
  PAUSE_REASONS,
  type PauseReason,
} from "@payroll/time-client/agent";
import { errorText, type MessageKey } from "../i18n/t";
import { Button } from "../ui/Button";
import { Card, SectionHeader, StatusChip, type KitTone } from "../ui/kit";
import { Sheet } from "../ui/templates";
import { hhmm } from "./model";
import { useWfh } from "./useWfh";
import s from "./wfhagent.module.css";

export const REASON: Record<PauseReason, MessageKey> = {
  break: "wfh.reasonBreak", personal: "wfh.reasonPersonal",
  appointment: "wfh.reasonAppointment", other: "wfh.reasonOther",
};

/** Pause with a reason from the fixed list (no free text is sent). */
export function PauseSheet(p: { open: boolean; onClose(): void }) {
  const { t, me, asOf, dispatch } = useWfh();
  const [reason, setReason] = useState<PauseReason>("break");
  return (
    <Sheet open={p.open} title={t("wfh.pauseTitle")} onClose={p.onClose}>
      <label className={s.field}>{t("wfh.pauseReason")}
        <select value={reason} onChange={(e) =>
          setReason(e.target.value as PauseReason)}>
          {PAUSE_REASONS.map((r) => (
            <option key={r} value={r}>{t(REASON[r])}</option>))}
        </select></label>
      <div className={s.row}>
        <Button variant="primary" onClick={() => {
          dispatch({ type: "wfha-pause", employeeId: me, reason,
            on: asOf });
          p.onClose();
        }}>{t("wfh.pauseConfirm")}</Button>
        <Button variant="secondary" onClick={p.onClose}>
          {t("wfh.cancel")}</Button>
      </div>
    </Sheet>
  );
}

/**
 * The Demo agent, labelled as one: start (handshake, then the first
 * batch), send the next batch, pause and resume, stop, and fill the
 * simulated history. It needs the person's agreement first.
 */
export function DemoAgent() {
  const { t, w, me, asOf, dispatch, session, readOnly } = useWfh();
  const [pausing, setPausing] = useState(false);
  const agreed = w.consents[me]?.decision === "granted";
  const today = w.days[me]?.[asOf];
  const on = session.phase === "running" || session.phase === "paused";
  const act = (type: "wfha-start" | "wfha-send" | "wfha-stop" |
    "wfha-resume" | "wfha-history") =>
    dispatch({ type, employeeId: me, on: asOf });
  const state = session.phase === "running" ? t("wfh.stateRunning")
    : session.phase === "paused" ? t("wfh.statePaused") : t("wfh.stateOff");
  const stateTone: KitTone = session.phase === "running" ? "positive"
    : session.phase === "paused" ? "attention" : "neutral";
  return (
    <Card as="section" labelledBy="wfh-demo" container>
      <SectionHeader id="wfh-demo" title={t("wfh.demoLabel")}
        action={<StatusChip tone={stateTone}>{state}</StatusChip>} />
      <p className={s.muted}>{t("wfh.demoNote")}</p>
      {!agreed && <p className={s.text}>{t("wfh.needConsent")}</p>}
      {session.refusal !== null && (
        <Card variant="tinted" tone="critical" pad="sm" informational>
          <p role="alert" className={s.text}>{t("wfh.refused",
            { reason: errorText({ code: session.refusal }, t) })}</p>
        </Card>)}
      {today !== undefined && (
        <p className={s.muted}>{today.open
          ? t("wfh.cursor", { time: hhmm(w.cursor[me] ?? today.clockIn),
            count: today.batches.length })
          : t("wfh.dayDone", { time: hhmm(today.clockOut ?? 0) })}</p>)}
      {!readOnly && agreed && (
        <div className={s.row}>
          {!on && (today === undefined || today.open) && (
            <Button variant="primary" onClick={() => act("wfha-start")}>
              {t("wfh.start")}</Button>)}
          {on && <Button variant="primary" onClick={() =>
            act("wfha-send")}>{t("wfh.send")}</Button>}
          {session.phase === "running" && <Button variant="secondary"
            onClick={() => setPausing(true)}>{t("wfh.pause")}</Button>}
          {session.phase === "paused" && <Button variant="secondary"
            onClick={() => act("wfha-resume")}>{t("wfh.resume")}</Button>}
          {on && <Button variant="secondary" onClick={() =>
            act("wfha-stop")}>{t("wfh.stop")}</Button>}
          <Button variant="secondary" onClick={() => act("wfha-history")}>
            {t("wfh.history")}</Button>
        </div>)}
      {agreed && <p className={s.muted}>{t("wfh.historyNote")}</p>}
      <PauseSheet open={pausing} onClose={() => setPausing(false)} />
    </Card>
  );
}

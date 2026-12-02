import type { ReactNode } from "react";
import { useDemo } from "../demo/state";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { useMakerChecker } from "../demo/makerChecker";
import b from "../ui/button.module.css";
import { DeclineControl } from "../ui/decline/DeclineControl";
import { useToast } from "../ui/Toast";
import type { StatusTone } from "../ui/templates";
import { AGENT_MONTH, AGENT_MONTH_TEXT } from "./source";
import { agentStatus, type AgentStatus } from "./state";

/**
 * The month's batch: its words, its steps and who may take them. HR
 * prepares and books, the General manager signs off or declines, and
 * each step can be taken back until the next one is made. Shared by the
 * statements list and each statement's page, so both say the same.
 */
export const STATUS_WORD: Record<AgentStatus, string> = {
  open: "Not prepared", waiting: "Waiting for sign-off",
  signed: "Signed off", declined: "Declined",
  booked: "Booked for payment",
};

export const STATUS_TONE: Record<AgentStatus, StatusTone> = {
  open: "neutral", waiting: "warn", signed: "done", declined: "neutral",
  booked: "done",
};

export function useMonth() {
  const { data, state, dispatch } = useDemo();
  const { lang, t } = useLocale();
  const toast = useToast();
  const mc = useMakerChecker();
  const month = state.agentMonths[AGENT_MONTH];
  const status = agentStatus(month);
  const stamp = { by: mc.makerId, role: state.role, on: mc.today };
  const who = (id: string): string => data.employee(id).name.en;
  const btn = (kind: "primary" | "secondary", label: string,
    onClick: () => void): ReactNode => (
    <button type="button" className={`${b.btn} ${b[kind]}`}
      onClick={onClick}>{label}</button>
  );
  const prepare = (): void => {
    dispatch({ type: "agentcom-prepare", month: AGENT_MONTH,
      prepared: stamp });
    toast.show(`Prepared the ${AGENT_MONTH_TEXT} statements. ` +
      `${mc.checker} can now sign them off`, () => dispatch({
      type: "agentcom-unprepare", month: AGENT_MONTH }));
  };
  const sign = (): void => {
    dispatch({ type: "agentcom-decide", month: AGENT_MONTH,
      decision: { ...stamp, verdict: "signed" } });
    toast.show("Signed off. HR can book them", () => dispatch({
      type: "agentcom-undecide", month: AGENT_MONTH }));
  };
  const decline = (reason: string): void => {
    dispatch({ type: "agentcom-decide", month: AGENT_MONTH,
      decision: { ...stamp, verdict: "declined", reason } });
    toast.show("Declined. HR can prepare them again", () => dispatch({
      type: "agentcom-undecide", month: AGENT_MONTH }));
  };
  const book = (): void => {
    dispatch({ type: "agentcom-book", month: AGENT_MONTH, booked: stamp });
    toast.show("Booked for payment outside this product. Nothing was " +
      "paid here", () => dispatch({ type: "agentcom-unbook",
      month: AGENT_MONTH }));
  };
  const hr = state.role === "hr";
  const gm = state.role === "gm";
  const actions: ReactNode = state.readOnly ? null : hr
    ? (status === "open" || status === "declined"
      ? btn("primary", status === "open" ? "Prepare statements"
        : "Prepare again", prepare)
      : status === "waiting" ? btn("secondary", "Take back",
        () => dispatch({ type: "agentcom-unprepare",
          month: AGENT_MONTH }))
        : status === "signed" ? btn("primary", "Book for payment", book)
          : status === "booked" ? btn("secondary", "Take back the booking",
            () => dispatch({ type: "agentcom-unbook",
              month: AGENT_MONTH })) : null)
    : gm ? (status === "waiting" ? (
      <>{btn("primary", "Sign off", sign)}
        <DeclineControl label={t("paydecline.declineLabel")}
          className={`${b.btn} ${b.secondary}`}
          title={t("paydecline.agentTitle")}
          submitLabel={t("paydecline.submit")} onDecline={decline} /></>)
      : status === "signed" || status === "declined"
        ? btn("secondary", "Take back the decision", () => dispatch({
          type: "agentcom-undecide", month: AGENT_MONTH })) : null)
      : null;
  const line = month === undefined ? "HR has not prepared them yet."
    : `Prepared by ${who(month.prepared.by)} on ` +
      `${formatDate(month.prepared.on, lang)}` +
      (month.decision === null ? "" : `; ${month.decision.verdict ===
        "signed" ? "signed off" : "declined"} by ${who(month.decision.by)} ` +
        `on ${formatDate(month.decision.on, lang)}`) +
      (month.booked === null ? "" : `; booked by ${
        who(month.booked.by)} on ${formatDate(month.booked.on, lang)}`) +
      ".";
  const reason = month?.decision?.verdict === "declined"
    ? month.decision.reason : null;
  return { month, status, actions, line, reason };
}

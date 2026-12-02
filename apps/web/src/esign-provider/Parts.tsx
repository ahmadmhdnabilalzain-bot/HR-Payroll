import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { useLocale } from "../i18n/LocaleProvider";
import { Card } from "../ui/kit";
import { PageFoot, PageHead } from "../ui/templates";
import type { ProviderState } from "@payroll/engine";
import type { SendEvent } from "./model";
import { SWITCH, type EpStep } from "./state";
import css from "./esignProvider.module.css";

/** The words of each fallback reason, and of each provider state. */
export const REASON_KEY = {
  chosen: "esignProvider.reasonChosen",
  "switched-off": "esignProvider.reasonSwitchedOff",
  unavailable: "esignProvider.reasonUnavailable",
  "send-failed": "esignProvider.reasonSendFailed",
} as const;

export const STATE_KEY = {
  sent: "esignProvider.stateSent",
  viewed: "esignProvider.stateViewed",
  signed: "esignProvider.stateSigned",
} as const;

/** The roles these pages open for (HR and the General manager). */
export const canSee = (role: string): boolean =>
  role === "hr" || role === "gm";

/** The shared handles the pages use: the log, the clock and a writer. */
export function useEp() {
  const { data, state, dispatch } = useDemo();
  const { t } = useLocale();
  const me = personFor(data, state.role);
  const on = data.esign.asOf;
  /** The feature switch, set on the Setup page (`FeatureRow`). */
  const enabled = state.featureOn[SWITCH];
  const add = (step: EpStep): void => dispatch({
    type: "esign-provider-log", event: { ...step, by: me, on } });
  const when = (iso: string, time: string): string =>
    t("esignProvider.sentAt", { date: data.esign.date(iso).display, time });
  /** One line on a send: the envelope, or the built-in reason. */
  const line = (e: SendEvent): string => e.route === "provider" &&
    e.envelope !== null
    ? t("esignProvider.sentLine", { id: e.envelope.envelopeId })
    : t("esignProvider.keptLine", { reason: t(REASON_KEY[e.reason === ""
      ? "chosen" : e.reason]) });
  const word = (st: ProviderState): string => t(STATE_KEY[st]);
  return { data, state, t, enabled, add, when, line, word,
    log: state.epLog };
}

/** A page that shows one line while the switch is off. */
export function OffPage(p: { title: string; lede: string }) {
  const { t } = useEp();
  return (
    <div className={css.page}>
      <PageHead title={p.title} lede={p.lede} />
      <Card informational pad="md">
        <p className={css.note} role="status">
          {t("esignProvider.offLine")}</p>
      </Card>
      <PageFoot />
    </div>
  );
}

export const statusHref = (docId?: string): string => docId === undefined
  ? hrefOf("esign-provider", "status")
  : hrefOf("esign-provider", "status", docId);

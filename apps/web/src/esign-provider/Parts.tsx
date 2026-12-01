import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { useLocale } from "../i18n/LocaleProvider";
import { useToast } from "../ui/Toast";
import { PageFoot, PageHead } from "../ui/templates";
import type { ProviderState } from "@payroll/engine";
import { settingOf, type SendEvent } from "./model";
import type { EpStep } from "./state";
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
  const enabled = settingOf(state.epLog).enabled;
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

/** The switch: one setting entry per change, off by default. */
export function SwitchRow() {
  const { t, enabled, add } = useEp();
  const toast = useToast();
  const flip = (): void => {
    add({ kind: "setting", enabled: !enabled });
    toast.show(enabled ? t("esignProvider.toastOff")
      : t("esignProvider.toastOn"));
  };
  return (
    <section className={css.card} aria-label={t("esignProvider.switchLabel")}>
      <button type="button" role="switch" aria-checked={enabled}
        className={css.switch} onClick={flip}>
        <span className={css.track} data-on={enabled ? "yes" : "no"}>
          <span className={css.knob} />
        </span>
        <span>{t("esignProvider.switchLabel")}: {enabled
          ? t("esignProvider.switchOn") : t("esignProvider.switchOff")}
        </span>
      </button>
      <p className={css.note}>{t("esignProvider.switchHelp")}</p>
    </section>
  );
}

/** A page that shows only the switch and one line while it is off. */
export function OffPage(p: { title: string; lede: string }) {
  const { t } = useEp();
  return (
    <div className={css.page}>
      <PageHead title={p.title} lede={p.lede} />
      <SwitchRow />
      <p className={css.note} role="status">
        {t("esignProvider.offLine")}</p>
      <PageFoot />
    </div>
  );
}

export const statusHref = (docId?: string): string => docId === undefined
  ? hrefOf("esign-provider", "status")
  : hrefOf("esign-provider", "status", docId);

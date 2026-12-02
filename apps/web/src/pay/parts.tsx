import { switchLabel } from "../demo/sign-in";
import { GoesIntoLine } from "../hrflags/GoesInto";
import type { ReactNode } from "react";
import { useSwitchRole } from "../demo/actions";
import { personOf } from "../demo/derive";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { reasonOf } from "../demo/decline-reason";
import { DeclineControl } from "../ui/decline/DeclineControl";
import { DeclineReason } from "../ui/decline/DeclineReason";
import { RowDeclineDecision } from "./RowDeclineDecision";
import type { MessageKey, T } from "../i18n/t";
import { Icon } from "../ui/Icon";
import b from "../ui/button.module.css";
import { useMakerChecker } from "../demo/makerChecker";
import { Status, type Tone } from "../ui/Status";
import { useToast } from "../ui/Toast";
import { Loading as Skeleton, PageHead }
  from "../ui/templates";
import { dayMonth, requestState, type RequestState, whoIs } from "./derive";
import type { PayRequest } from "./pay-state";
import s from "./pay.module.css";

export type { Tone };
export { Status };

export const REQUEST_WORD: Record<RequestState, MessageKey> = {
  waiting: "swPay.partsWaiting", agreed: "swPay.partsSignedOff",
  declined: "swPay.partsDeclined", withdrawn: "swPay.partsWithdrawn",
};

export const REQUEST_TONE: Record<RequestState, Tone> = {
  waiting: "check", agreed: "done", declined: "neutral",
  withdrawn: "neutral",
};

export function RequestStatus(p: { r: PayRequest }) {
  const { t } = useLocale();
  const { state } = useDemo();
  const st = requestState(state, p.r);
  return <Status tone={REQUEST_TONE[st]}>{t(REQUEST_WORD[st])}</Status>;
}

/** Pay records are for HR and the General manager only. */
export function NotFound(p: { what: string; back: { label: string;
  href: string } }) {
  const { t } = useLocale();
  return (
    <div className={s.page}>
      <PageHead title={t("swPay.partsNoSuch", { what: p.what })}
        back={p.back} lede={t("swPay.partsNotFound", { what: p.what })} />
    </div>
  );
}

export const Loading = () => {
  const { t } = useLocale();
  return <Skeleton label={t("swPay.partsLoading")} />;
};

/** "Signed off by Khalid Al Nuaimi, General manager, 27 October". */
function decidedLine(t: T, st: RequestState, who: string,
  date: string): string {
  return t(st === "agreed" ? "swPay.partsSignedOffBy"
    : "swPay.partsDeclinedBy", { who, date });
}

/**
 * A request made in the demo: who prepared it, who decides, and the
 * decision. Only the checker (the GM) decides; HR can view the screen
 * as the GM, or withdraw while it waits. Every step can be undone.
 */
export function RequestPanel(p: { r: PayRequest; what: string }) {
  const { lang, t } = useLocale();
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const switchRole = useSwitchRole();
  const st = requestState(state, p.r);
  const me = personOf(data, state.role);
  const isChecker = me === p.r.checkerId;
  const gmDecides = p.r.checkerId === data.runPeople().checkerId;
  const today = dayMonth(data.payCalendar().asOf, lang);
  const checker = whoIs(data, p.r.checkerId);
  const signOff = (): void => {
    dispatch({ type: "decide", id: p.r.approvalId, verdict: "approve" });
    toast.show(t("swPay.partsToastSignedOff", { what: p.what }),
      () => dispatch({ type: "undecide", id: p.r.approvalId }));
  };
  const declineWith = (reason: string): void => {
    dispatch({ type: "decide", id: p.r.approvalId, verdict: "decline",
      reason });
    toast.show(t("swPay.partsToastDeclined", { what: p.what }),
      () => dispatch({ type: "undecide", id: p.r.approvalId }));
  };
  return (
    <section className={s.section} aria-label={t("swPay.partsDecision")}>
      <ol className={s.chain}>
        <li className={s.chainItem} data-state="done">
          <span className={s.node} aria-hidden="true">
            <Icon name="check" size={14} />
          </span>
          <div>
            <p className={s.chainLabel}>{t("swPay.partsPrepared")}</p>
            <p className={s.chainWho}>{whoIs(data, p.r.makerId)}</p>
            <p className={s.chainLabel}>
              {dayMonth(p.r.requestedOn, lang)}</p>
          </div>
        </li>
        <li className={s.chainItem} data-state={st === "agreed" ? "done"
          : st === "declined" ? "bad" : "now"}>
          <span className={s.node} aria-hidden="true">
            {st === "agreed" ? <Icon name="check" size={14} />
              : st === "declined" ? <Icon name="x" size={14} /> : null}
          </span>
          <div>
            <p className={s.chainLabel}>{t("swPay.partsDecision")}</p>
            <p className={s.chainWho}>
              {st === "waiting"
                ? t("swPay.partsWaitingFor", { who: checker })
                : st === "withdrawn" ? t("swPay.partsWithdrawnBefore")
                  : decidedLine(t, st, checker, today)}
            </p>
          </div>
        </li>
      </ol>
      <GoesIntoLine />
      <DeclineReason reason={reasonOf(state.declineReasons,
        p.r.approvalId)} className={s.muted} />
      {st === "waiting" && isChecker && (
        <div className={s.decide}>
          <p>{t("swPay.partsYouDecide")}</p>
          <button type="button" className={`${b.btn} ${b.primary}`}
            onClick={signOff}>
            {t("swPay.partsSignOff")}</button>
          <DeclineControl label={t("swPay.partsDecline")}
            className={`${b.btn} ${b.quiet}`}
            title={t("paydecline.partTitle", { what: p.what })}
            submitLabel={t("paydecline.submit")} onDecline={declineWith} />
        </div>
      )}
      {st === "waiting" && !isChecker && (
        <div className={s.decide}>
          <p>{t("swPay.partsOnlyDecides",
            { name: data.employee(p.r.checkerId).name.en })}</p>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={() => switchRole(gmDecides ? "gm" : "hr")}>
            {switchLabel(data, gmDecides ? "gm" : "hr")}
          </button>
          {me === p.r.makerId && (
            <button type="button" className={`${b.btn} ${b.quiet}`}
              onClick={() => {
                dispatch({ type: "pay-withdraw", id: p.r.id });
                toast.show(t("swPay.partsToastWithdrawn", { what: p.what }),
                  () => dispatch({ type: "pay-restore", id: p.r.id }));
              }}>{t("swPay.partsWithdraw")}</button>
          )}
        </div>
      )}
      {st !== "waiting" && st !== "withdrawn" && isChecker && (
        <div className={s.decide}>
          <p>{t("swPay.partsChangedMind")}</p>
          <button type="button" className={`${b.btn} ${b.quiet}`}
            onClick={() => dispatch({ type: "undecide",
              id: p.r.approvalId })}>
            {t("swPay.partsTakeBackDecision")}</button>
        </div>
      )}
    </section>
  );
}

/**
 * A request's decision on its list row: Sign off and Decline for the
 * checker (the same rule as RequestPanel), who it waits for otherwise,
 * and Undo for the checker once decided. `decide` records who, role and
 * date; the toast offers undo.
 */
export function RequestRow(p: { r: PayRequest | null; what: string }) {
  const { t } = useLocale();
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const r = p.r;
  if (r === null) return null;
  const st = requestState(state, r);
  if (st === "withdrawn") return null;
  const mine = personOf(data, state.role) === r.checkerId;
  const signOff = (): void => {
    dispatch({ type: "decide", id: r.approvalId, verdict: "approve" });
    toast.show(t("swPay.partsToastSignedOff", { what: p.what }),
      () => dispatch({ type: "undecide", id: r.approvalId }));
  };
  const declineWith = (reason: string): void => {
    dispatch({ type: "decide", id: r.approvalId, verdict: "decline",
      reason });
    toast.show(t("swPay.partsToastDeclined", { what: p.what }),
      () => dispatch({ type: "undecide", id: r.approvalId }));
  };
  return (
    <RowDeclineDecision open={st === "waiting"} mine={mine}
      waitingFor={data.employee(r.checkerId).name.en}
      yes={{ label: t("swPay.partsSignOff"), run: signOff }}
      decline={{ label: t("swPay.partsDecline"),
        submit: t("paydecline.submit"),
        title: t("paydecline.partTitle", { what: p.what }),
        onDecline: declineWith }}
      undo={mine ? () => dispatch({ type: "undecide",
        id: r.approvalId }) : undefined} />
  );
}

export { useMakerChecker };

/** Pay records are HR's and the GM's: the shell's refusal. */
export { Outside } from "../shell/Outside";

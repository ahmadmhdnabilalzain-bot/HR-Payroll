import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { DeclineControl } from "../ui/decline/DeclineControl";
import { useToast } from "../ui/Toast";
import { canWithdraw } from "./flow";
import type { Row } from "./model";
import s from "./resign.module.css";

/**
 * The decision, in place: the person whose step waits signs off (or
 * accepts) or declines; the person leaving may withdraw until someone
 * has decided. Every step has an Undo in its toast. Used on the
 * record page and in the item page's fix (the one rule).
 */
export function Decide(p: { row: Row }) {
  const { t } = useLocale();
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const me = personFor(data, state.role);
  const r = p.row;
  const pr = r.progress;
  if (state.readOnly) return null;
  const step = pr.phase === "waiting" && pr.current?.personId === me
    ? pr.current : null;
  const mayWithdraw = r.source === "employee" && r.employeeId === me &&
    canWithdraw(pr);
  if (step === null && !mayWithdraw) return null;
  const make = (verdict: "signed" | "declined" | "withdrawn",
    order: number, said: string, comment = ""): void => {
    dispatch({ type: "resign-mark", mark: { target: r.id, order, verdict,
      by: me, on: data.people.asOf, comment } });
    toast.show(said, () => dispatch({ type: "resign-unmark",
      target: r.id }));
  };
  return (
    <div className={s.row}>
      {step !== null && (
        <>
          <button type="button" className={`${b.btn} ${b.primary}`}
            onClick={() => make("signed", step.order, step.verb ===
              "accept" ? t("resign.acceptedToast", { name: r.name })
              : t("resign.signedToast", { name: r.name }))}>
            {step.verb === "accept" ? t("resign.accept")
              : t("resign.signOff")}</button>
          <DeclineControl label={t("resign.decline")}
            title={t("resign.declineTitle")}
            submitLabel={t("resign.decline")}
            className={`${b.btn} ${b.secondary}`}
            onDecline={(reason) => make("declined", step.order,
              t("resign.declinedToast", { name: r.name }), reason)} />
        </>
      )}
      {mayWithdraw && (
        <button type="button" className={`${b.btn} ${b.quiet}`}
          onClick={() => make("withdrawn", 0, t("resign.withdrawnToast"))}>
          {t("resign.withdraw")}</button>
      )}
    </div>
  );
}

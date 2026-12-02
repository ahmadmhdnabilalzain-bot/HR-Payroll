import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { useToast } from "../ui/Toast";
import { DeclineControl } from "../ui/decline/DeclineControl";

/**
 * The Decline button of a leave request, and the sheet that asks why.
 * Every screen that lists leave to decide uses this one control, so the
 * reason is asked everywhere. The toast's Undo takes the decision and
 * its reason back.
 */
export function DeclineLeave(p: { approvalId: string; name: string;
  className: string }) {
  const { t } = useLocale();
  const { dispatch } = useDemo();
  const toast = useToast();
  return (
    <DeclineControl label={t("timeoff.decline")} className={p.className}
      title={t("timeoff.declineTitle", { name: p.name })}
      submitLabel={t("timeoff.declineSubmit")}
      onDecline={(reason) => {
        dispatch({ type: "decide", id: p.approvalId, verdict: "decline",
          reason });
        toast.show(t("timeoff.declinedToast", { name: p.name }), () =>
          dispatch({ type: "undecide", id: p.approvalId }));
      }} />
  );
}

import { fils } from "@payroll/engine";
import type { ProposalKind } from "../../demo/intel-state";
import { useLocale } from "../../i18n/LocaleProvider";
import type { MessageKey } from "../../i18n/t";
import b from "../../ui/button.module.css";
import { DeclineControl } from "../../ui/decline/DeclineControl";
import { DeclineReason } from "../../ui/decline/DeclineReason";
import { Money } from "../../ui/Money";
import { decidesProposals } from "./access";
import { useMaskText } from "../../ui/mask";
import { useIntel } from "./useIntel";
import s from "./intel.module.css";

const WORD: Record<"open" | "signed-off" | "declined", MessageKey> = {
  open: "swIntelGov.lawStWaiting", "signed-off": "swIntelGov.propSigned",
  declined: "swIntelGov.lawStDeclined" };

/**
 * The proposals this module has saved. They are not approvals: they
 * never reach the inbox or the "Waiting for a decision" count, and
 * signing one off changes nothing in pay or hiring (it records the
 * General manager's decision for HR to act on through the normal flows).
 */
export function Proposals(p: { kind: ProposalKind }) {
  const { t } = useLocale();
  const { intel, who, run, actor } = useIntel();
  const mask = useMaskText();
  const mine = intel.proposals.filter((x) => x.kind === p.kind);
  if (mine.length === 0) return null;
  const decide = decidesProposals(who);
  return (
    <div className={s.section}>
      <h2 className={s.h2}>{t("swIntelGov.propTitle")}</h2>
      <p className={s.muted}>{t("swIntelGov.propNote")}</p>
      <ul className={s.list}>
        {mine.map((x) => (
          <li key={x.id} className={s.item}>
            <span><strong>{mask(x.title)}</strong><br />{mask(x.summary)}{" "}
              <Money value={fils(x.monthlyFils)} size="sm" />{" "}
              {t("swIntelGov.perMonth")}
            </span>
            <span className={s.row}>
              <span className={s.mark}>{t(WORD[x.status])}</span>
              {x.status === "open" && decide && (<>
                <button type="button" className={`${b.btn} ${b.primary}`}
                  onClick={() => run({ op: "decide", id: x.id,
                    status: "signed-off", by: actor },
                  t("swIntelGov.propSignToast"))}>
                  {t("swIntelGov.signOff")}</button>
                <DeclineControl label={t("swIntelGov.decline")}
                  className={`${b.btn} ${b.secondary}`}
                  title={t("swIntelGov.propDeclineTitle")}
                  submitLabel={t("swIntelGov.decline")}
                  onDecline={(reason) => run({ op: "decide", id: x.id,
                    status: "declined", by: actor, reason },
                  t("swIntelGov.lawDeclineToast"))} /></>)}
            </span>
            {x.status === "declined" && (
              <DeclineReason reason={x.declineReason} />)}
          </li>))}
      </ul>
    </div>
  );
}

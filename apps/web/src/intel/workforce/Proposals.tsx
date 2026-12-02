import { fils } from "@payroll/engine";
import type { ProposalKind } from "../../demo/intel-state";
import { useLocale } from "../../i18n/LocaleProvider";
import type { MessageKey } from "../../i18n/t";
import b from "../../ui/button.module.css";
import { Money } from "../../ui/Money";
import { Card, SectionHeader, StatusChip, type KitTone } from "../../ui/kit";
import { decidesProposals } from "./access";
import { useMaskText } from "../../ui/mask";
import { useIntel } from "./useIntel";
import s from "./intel.module.css";

type Status = "open" | "signed-off" | "declined";

const WORD: Record<Status, MessageKey> = {
  open: "swIntelGov.lawStWaiting", "signed-off": "swIntelGov.propSigned",
  declined: "swIntelGov.lawStDeclined" };

const TONE: Record<Status, KitTone> = {
  open: "attention", "signed-off": "positive", declined: "neutral" };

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
    <Card as="section" labelledBy="pr-h" pad="md" container>
      <SectionHeader level={2} id="pr-h" title={t("swIntelGov.propTitle")} />
      <p className={s.muted}>{t("swIntelGov.propNote")}</p>
      <ul className={s.lines}>
        {mine.map((x) => (
          <li key={x.id} className={s.line}>
            <span><strong>{mask(x.title)}</strong><br />{mask(x.summary)}{" "}
              <Money value={fils(x.monthlyFils)} size="sm" />{" "}
              {t("swIntelGov.perMonth")}
            </span>
            <span className={s.row}>
              <StatusChip tone={TONE[x.status]}>{t(WORD[x.status])}
              </StatusChip>
              {x.status === "open" && decide && (<>
                <button type="button" className={`${b.btn} ${b.primary}`}
                  onClick={() => run({ op: "decide", id: x.id,
                    status: "signed-off", by: actor },
                  t("swIntelGov.propSignToast"))}>
                  {t("swIntelGov.signOff")}</button>
                <button type="button" className={`${b.btn} ${b.secondary}`}
                  onClick={() => run({ op: "decide", id: x.id,
                    status: "declined", by: actor },
                  t("swIntelGov.lawDeclineToast"))}>
                  {t("swIntelGov.decline")}</button></>)}
            </span>
          </li>))}
      </ul>
    </Card>
  );
}

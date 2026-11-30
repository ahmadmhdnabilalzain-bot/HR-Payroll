import type { StatusTone } from "../../ui/templates";
import { bonusStatus, type BonusRun, type BonusStatus }
  from "../../demo/bonus-state";
import { StatusPill } from "../../ui/templates";
import { useLocale } from "../../i18n/LocaleProvider";
import type { MessageKey } from "../../i18n/t";

/** Status as the screens word it: signed off, never approved. */
export const BONUS_WORD: Record<BonusStatus, MessageKey> = {
  draft: "swPay.bonWordDraft", waiting: "swPay.bonWordWaiting",
  signed: "swPay.bonWordSigned", declined: "swPay.bonWordDeclined",
};

export const BONUS_TONE: Record<BonusStatus, StatusTone> = {
  draft: "neutral", waiting: "warn", signed: "done", declined: "neutral",
};

export function BonusState(p: { run: BonusRun }) {
  const { t } = useLocale();
  const st = bonusStatus(p.run);
  return <StatusPill tone={BONUS_TONE[st]}>{t(BONUS_WORD[st])}</StatusPill>;
}

export const BONUS_LIST = "bonus";

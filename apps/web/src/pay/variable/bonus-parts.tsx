import { bonusStatus, type BonusRun, type BonusStatus }
  from "../../demo/bonus-state";
import type { StatusTone } from "../../ui/templates";
import { StatusChip, type KitTone } from "../../ui/kit";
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

/** The kit's tone for each status: the same word, a shape and a tint. */
export const BONUS_KIT_TONE: Record<BonusStatus, KitTone> = {
  draft: "neutral", waiting: "attention", signed: "positive",
  declined: "neutral",
};

export function BonusState(p: { run: BonusRun }) {
  const { t } = useLocale();
  const st = bonusStatus(p.run);
  return (
    <StatusChip tone={BONUS_KIT_TONE[st]}>{t(BONUS_WORD[st])}</StatusChip>
  );
}

export const BONUS_LIST = "bonus";

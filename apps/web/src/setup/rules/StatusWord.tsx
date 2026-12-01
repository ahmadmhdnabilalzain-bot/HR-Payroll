import { useLocale } from "../../i18n/LocaleProvider";
import type { MessageKey } from "../../i18n/t";
import { StatusChip, type KitTone } from "../../ui/kit";
import type { RuleStatus } from "./data";

/** ok -> positive, warn -> attention, stop -> critical, else neutral. */
const TONE: Record<RuleStatus, KitTone> = { official: "positive",
  secondary: "attention", convention: "neutral", hypothetical: "neutral",
  unsourced: "critical" };

/** The words of `STATUS_WORD` and `STATUS_MEANS` of data.ts. */
export const WORD_KEY: Record<RuleStatus, MessageKey> = {
  official: "swSetup.stOfficial", secondary: "swSetup.stSecondary",
  convention: "swSetup.stConvention", hypothetical: "swSetup.stHypothetical",
  unsourced: "swSetup.stUnsourced" };
export const MEANS_KEY: Record<RuleStatus, MessageKey> = {
  official: "swSetup.stmOfficial", secondary: "swSetup.stmSecondary",
  convention: "swSetup.stmConvention", hypothetical: "swSetup.stmHypothetical",
  unsourced: "swSetup.stmUnsourced" };

/** The source status as a kit status chip: a word, never colour alone. */
export function StatusWord(p: { status: RuleStatus }) {
  const { t } = useLocale();
  return (
    <StatusChip tone={TONE[p.status]}>{t(WORD_KEY[p.status])}</StatusChip>
  );
}

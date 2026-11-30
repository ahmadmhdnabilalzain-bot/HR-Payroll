import { useLocale } from "../../i18n/LocaleProvider";
import type { MessageKey } from "../../i18n/t";
import type { RuleStatus } from "./data";
import s from "./rules.module.css";

const TONE: Record<RuleStatus, string> = { official: "law",
  secondary: "second", convention: "ours", hypothetical: "plain",
  unsourced: "check" };

/** The words of `STATUS_WORD` and `STATUS_MEANS` of data.ts. */
export const WORD_KEY: Record<RuleStatus, MessageKey> = {
  official: "swSetup.stOfficial", secondary: "swSetup.stSecondary",
  convention: "swSetup.stConvention", hypothetical: "swSetup.stHypothetical",
  unsourced: "swSetup.stUnsourced" };
export const MEANS_KEY: Record<RuleStatus, MessageKey> = {
  official: "swSetup.stmOfficial", secondary: "swSetup.stmSecondary",
  convention: "swSetup.stmConvention", hypothetical: "swSetup.stmHypothetical",
  unsourced: "swSetup.stmUnsourced" };

/** The source status as a word with a dot (never colour alone). */
export function StatusWord(p: { status: RuleStatus }) {
  const { t } = useLocale();
  return (
    <span className={s.status} data-tone={TONE[p.status]}>
      {t(WORD_KEY[p.status])}
    </span>
  );
}

import { useLocale } from "../i18n/LocaleProvider";
import { openCommand } from "./commandBus";
import { buttonClass } from "../ui/Button";
import { Glyph } from "./glyphs";
import s from "./AskField.module.css";

/**
 * The visible "Ask" entry for Home and People (LEDGER 24cq): a field
 * that looks like a field and opens the command surface ready for a
 * question (the "?" scope), so the rule-based answers are one click from
 * the page, not only behind Cmd K. The Home workstream places it.
 */
export function AskField(p: { className?: string }) {
  const { t } = useLocale();
  return (
    <button type="button"
      className={buttonClass("secondary", "m",
        `${s.field} ${p.className ?? ""}`)}
      data-ask=""
      onClick={() => openCommand("ask")}>
      <Glyph name="ask" size={18} />
      <span className={s.text}>{t("nav.cmdAskHint")}</span>
      <kbd className={s.kbd} aria-hidden="true">?</kbd>
    </button>
  );
}

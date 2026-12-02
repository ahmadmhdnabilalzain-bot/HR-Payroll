import type { Fils } from "@payroll/engine";
import { useLocale } from "../i18n/LocaleProvider";
import p from "../pay/pay.module.css";
import s from "./exitdocs.module.css";
import { Money } from "../ui/Money";
import { shown } from "./model";
import { hintWord, lineWord, statusWord } from "./words";
import type { SettleLine } from "./state";

/**
 * The lines of a settlement document and their total, the same list
 * for HR's panel and for the leaver's own page. Every amount is drawn
 * by <Money/>, so Hide amounts masks it; a line that is not worked out
 * says "Needs HR decision" or "Not computed" and is not in the total.
 */
export function DocLines(q: { lines: readonly SettleLine[]; total: Fils }) {
  const { t } = useLocale();
  return (
    <ul className={s.lines} aria-label={t("exitdoc.linesTitle")}>
      {q.lines.map((l) => {
        const amount = shown(l);
        return (
          <li key={l.id} className={p.row} data-line={l.id}>
            <span className={p.rowText}>{lineWord(t, l)}
              <small>{[hintWord(t, l.id), l.basis].filter((v) => v !== "")
                .join(". ")}</small>
            </span>
            <span className={p.rowEnd}>
              {amount !== null && <Money value={amount} size="sm" />}
              {(amount === null || l.status !== "computed") && (
                <small className={p.muted}> {statusWord(t, l.status)}
                </small>)}
            </span>
          </li>);
      })}
      <li className={p.row}>
        <span className={p.rowText}><strong>{t("exitdoc.total")}</strong>
          <small>{t("exitdoc.totalNote")}</small></span>
        <span className={p.rowEnd}><Money value={q.total} size="md" />
        </span>
      </li>
    </ul>
  );
}

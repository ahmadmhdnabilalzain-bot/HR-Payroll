import { useDemo } from "../demo/state";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { useReportsSource } from "../reports/load";
import { useMaskText } from "../ui/mask";
import { datedFacts, trailOf } from "./history";
import type { ItemModel } from "./types";
import s from "./item.module.css";

/**
 * History: how did this happen, since when, was there a fix. The
 * first list is the audit trail (who did what, newest first); the
 * second is the record's own dated facts. An item nobody has touched
 * says so rather than inventing a past.
 */
export function History(p: { m: ItemModel }) {
  const { state } = useDemo();
  const { lang } = useLocale();
  const mask = useMaskText();
  const src = useReportsSource();
  const rows = trailOf(p.m, src.auditWith(state.auditAdded).rows);
  const facts = datedFacts(p.m);
  return (
    <aside className={s.history} aria-labelledby="item-history">
      <h2 id="item-history" className={s.h2}>History</h2>
      {rows.length === 0 ? (
        <p className={s.quiet}>Nobody has acted on this yet. Each step you
          take here is written down with your name.</p>
      ) : (
        <ol className={s.trail}>
          {rows.map((r) => (
            <li key={r.key}>
              <span className={s.when}>{r.when}</span>
              <strong>{r.action}</strong>
              <span>{mask(r.summary)}</span>
              <span className={s.quiet}>{r.who}</span>
            </li>
          ))}
        </ol>
      )}
      {facts.length > 0 && (
        <>
          <h3 className={s.h3}>From the record</h3>
          <ol className={s.trail}>
            {facts.map((f) => (
              <li key={`${f.label}-${f.iso ?? ""}`}>
                <span className={s.when}>{formatDate(f.iso ?? "", lang)}
                </span>
                <strong>{f.label}</strong>
                <span>{mask(f.value)}</span>
              </li>
            ))}
          </ol>
        </>
      )}
    </aside>
  );
}

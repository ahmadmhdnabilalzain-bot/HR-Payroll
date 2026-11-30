import { useLocale } from "../i18n/LocaleProvider";
import { MONEY_MASK } from "../ui/mask";
import { useDocread } from "./useDocread";
import s from "./docread.module.css";

/**
 * On an IT request: the supplier invoices attached to it, as draft cost
 * notes for finance. Read only. The IT role sees no figure; the note
 * says finance has it.
 */
export function CostNote(p: { askId: string }) {
  const { t } = useLocale();
  const { state, canSee } = useDocread();
  const notes = state.drafts.filter((d) => d.target === "it-cost" &&
    d.subject === p.askId);
  if (notes.length === 0) return null;
  return (
    <div className={s.dropBar}>
      <ul className={s.rows} aria-label={t("swRecon.costNotesLabel")}>
        {notes.map((d) => (
          <li key={d.id} className={s.row}>
            <div className={s.rowMain}>
              <strong>{t("swRecon.costNoteTitle")}</strong>
              <span>{[d.values.supplier, d.values.number,
                (d.values.total ?? "") === "" ? "" : canSee ? d.values.total
                  : MONEY_MASK].filter((x) => x !== undefined && x !== "")
                .join(", ")}</span>
              <span className={s.muted}>{d.state === "signed-off"
                ? t("swRecon.costNoteSigned")
                : d.state === "declined" ? t("swRecon.costNoteDeclined")
                  : t("swRecon.costNoteDraft")}</span>
            </div>
            <span className={s.status} data-state={d.state}>
              {d.state === "draft" ? t("swRecon.stateDraft")
                : d.state === "signed-off" ? t("swRecon.stateSignedOff")
                  : t("swRecon.stateDeclined")}</span>
          </li>))}
      </ul>
    </div>
  );
}

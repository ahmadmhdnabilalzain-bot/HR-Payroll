import { MONEY_MASK } from "../ui/mask";
import { useDocread } from "./useDocread";
import s from "./docread.module.css";

/**
 * On an IT request: the supplier invoices attached to it, as draft cost
 * notes for finance. Read only. The IT role sees no figure; the note
 * says finance has it.
 */
export function CostNote(p: { askId: string }) {
  const { state, canSee } = useDocread();
  const notes = state.drafts.filter((d) => d.target === "it-cost" &&
    d.subject === p.askId);
  if (notes.length === 0) return null;
  return (
    <div className={s.dropBar}>
      <ul className={s.rows} aria-label="Cost notes from documents">
        {notes.map((d) => (
          <li key={d.id} className={s.row}>
            <div className={s.rowMain}>
              <strong>Cost note from a document</strong>
              <span>{[d.values.supplier, d.values.number,
                (d.values.total ?? "") === "" ? "" : canSee ? d.values.total
                  : MONEY_MASK].filter((x) => x !== undefined && x !== "")
                .join(", ")}</span>
              <span className={s.muted}>{d.state === "signed-off"
                ? "Signed off for finance."
                : d.state === "declined" ? "Declined."
                  : "Draft. Waiting for a person in finance, HR or the " +
                    "General manager to sign it off."}</span>
            </div>
            <span className={s.status} data-state={d.state}>
              {d.state === "draft" ? "Draft" : d.state === "signed-off"
                ? "Signed off" : "Declined"}</span>
          </li>))}
      </ul>
    </div>
  );
}

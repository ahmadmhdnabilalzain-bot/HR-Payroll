import type { MessageKey } from "../i18n/t";
import { changeIsOpen, type ChangeRow } from "../people/requests/model";

/**
 * The change sheet's item (a field id from the request package) as
 * the person's own rows see it: the request already waiting for the
 * same item, newest first. Only one waiting request per item is kept,
 * so the sheet offers "Replace it" when this list is not empty.
 */
export function waitingFor(rows: readonly ChangeRow[], me: string,
  fieldId: string): ChangeRow[] {
  return rows.filter((r) => r.employeeId === me && r.fieldId === fieldId &&
    changeIsOpen(r)).sort((a, b) => b.raisedOn.localeCompare(a.raisedOn));
}

/** Words for the item in "A change to ... is already waiting", by id. */
export const ITEM_WORD: Readonly<Record<string, MessageKey>> = {
  mobile: "swProMeDocs.meChangeItemMobile",
  address: "swProMeDocs.meChangeItemAddress",
  emergency: "swProMeDocs.meChangeItemEmergency",
  marital: "swProMeDocs.meChangeItemMarital",
  name: "swProMeDocs.meChangeItemName",
  dependant: "swProMeDocs.meChangeItemDependant",
};

/** The hint under "The new value", by item id. */
export const ITEM_HINT: Readonly<Record<string, MessageKey>> = {
  mobile: "swProMeDocs.meChangeHintMobile",
  address: "swProMeDocs.meChangeHintAddress",
  emergency: "swProMeDocs.meChangeHintEmergency",
  marital: "swProMeDocs.meChangeHintMarital",
  name: "swProMeDocs.meChangeHintName",
  dependant: "swProMeDocs.meChangeHintDependant",
};

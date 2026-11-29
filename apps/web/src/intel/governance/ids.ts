/**
 * Item ids for `#/item/gov/<id>`: "f.<finding id>" for a payroll check,
 * "s.<request id>" for a step-up request. One item type, so the shared
 * item page needs one entry, not two.
 */
export const findingItemId = (findingId: string): string => `f.${findingId}`;
export const stepItemId = (requestId: string): string => `s.${requestId}`;

export type GovRef = { kind: "f" | "s"; id: string };

export function parseGovRef(id: string): GovRef | null {
  const k = id.slice(0, 2);
  const rest = id.slice(2);
  if ((k === "f." || k === "s.") && rest !== "") {
    return { kind: k === "f." ? "f" : "s", id: rest };
  }
  return null;
}

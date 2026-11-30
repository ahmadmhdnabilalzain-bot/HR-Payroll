import type { ReactNode } from "react";

/** The marker a message carries where a component is drawn. */
export const SLOT = "\u0001";

/**
 * A translated message with one component inside it (a money figure):
 * the message holds `{x}`, the caller passes `{ x: SLOT }`, and the
 * component is drawn where the marker was.
 */
export function Slot(p: { text: string; el: ReactNode }) {
  const [before, after] = p.text.split(SLOT);
  return <>{before}{p.el}{after}</>;
}

import { fils, type Fils } from "@payroll/engine";

/**
 * "1234.50" typed by a person, as fils. The wire format is the
 * contract's alone (a boundary test), so this module reads what people
 * type with its own small parser and the screens check the shape first.
 */
export function typedFils(text: string): Fils | null {
  const m = /^(\d{1,12})(?:\.(\d{1,2}))?$/.exec(text.trim());
  if (m === null) return null;
  return fils(BigInt(m[1]!) * 100n + BigInt((m[2] ?? "").padEnd(2, "0")
    || "0"));
}

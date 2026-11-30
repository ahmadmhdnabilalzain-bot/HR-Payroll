/**
 * Masking of customer details. A seat that reads the desk without
 * working a ticket (an auditor, the chairman) sees a masked e-mail
 * address and no phone number: enough to tell two customers apart, not
 * enough to contact one. Agents and managers see the address in full.
 * The ticket's text is never altered.
 */
export function maskEmail(e: string): string {
  const at = e.indexOf("@");
  if (at < 1) return e === "" ? "" : "••••";
  return `${e.slice(0, 1)}••••${e.slice(at)}`;
}

export const showDetails = (access: string): boolean =>
  access === "manager" || access === "agent" || access === "it";

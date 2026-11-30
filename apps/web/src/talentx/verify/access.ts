import type { Role } from "../../demo/state";

/**
 * Who sees what. HR edits. The General manager reads and signs off a
 * held outcome. A hiring manager sees only a one-word chip for the
 * candidates on their own requisitions, never a detail. IT and the
 * employee see none of it.
 */
export interface VerifyRights { read: boolean; edit: boolean;
  signoff: boolean; details: boolean; chip: boolean }

export function verifyRights(role: Role): VerifyRights {
  const none = { read: false, edit: false, signoff: false, details: false,
    chip: false };
  if (role === "hr") {
    return { ...none, read: true, edit: true, details: true };
  }
  if (role === "gm") {
    return { ...none, read: true, signoff: true, details: true };
  }
  return role === "manager" ? { ...none, chip: true } : none;
}

export const MASKED = "••••••";

/** Contact details and nationality: HR and the General manager only. */
export const maskDetail = (role: Role, value: string): string =>
  verifyRights(role).details ? value : MASKED;

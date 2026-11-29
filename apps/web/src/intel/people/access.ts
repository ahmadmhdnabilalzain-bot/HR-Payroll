import type { Level, Speaker } from "./whistle";

/**
 * Who may open what, pure (spec rule R4: IT sees no personal content
 * in any of these). A viewer is the base role, the seat grants it
 * holds, whether it is the read-only chairman's seat, and the person
 * it stands for. The base role "it" is refused everywhere here.
 */
export interface Viewer {
  role: "hr" | "gm" | "manager" | "employee" | "it";
  grants: readonly string[];
  readOnly: boolean;
  me: string;
}

const holds = (v: Viewer, g: string): boolean => v.grants.includes(g);
const office = (v: Viewer): boolean => v.role === "hr" || v.role === "gm";

/** Regulated exits: HR, the General manager, the compliance seat. */
export const canExit = (v: Viewer): boolean =>
  office(v) || holds(v, "compliance_officer");

/** Who may record a step (not the read-only seat). */
export const canRecordExit = (v: Viewer): boolean =>
  !v.readOnly && (v.role === "hr" || holds(v, "compliance_officer"));

/** The leaver's knowledge: who may read an entry. */
export function canReadWiki(v: Viewer, e: { managerId: string | null;
  successorId: string | null }, chain: readonly string[]): boolean {
  if (v.role === "it") return false;
  if (office(v)) return true;
  if (e.successorId === v.me || e.managerId === v.me) return true;
  return v.role === "manager" && chain.includes(v.me);
}

/** Older, off-roster notes are readable by managers, HR and the GM. */
export const canBrowseWiki = (v: Viewer): boolean =>
  v.role === "hr" || v.role === "gm" || v.role === "manager";

export const canSurvey = (v: Viewer): boolean => v.role === "hr" &&
  !v.readOnly;

/** Concerns: HR, the reviewer seat; the GM only once passed up. */
export function canSeeCase(v: Viewer, level: Level,
  reviewerGrant: string): boolean {
  if (v.role === "it") return false;
  if (v.role === "hr" || holds(v, reviewerGrant)) return true;
  if (v.role === "gm") return level === "gm" || level === "chair";
  return holds(v, "chairman_readonly") && level === "chair";
}

/** The role a responder speaks as, or null when not a responder. */
export function speakerOf(v: Viewer, reviewerGrant: string): Speaker | null {
  if (v.readOnly || v.role === "it") return null;
  if (v.role === "hr") return "hr";
  if (holds(v, reviewerGrant)) return "reviewer";
  return v.role === "gm" ? "gm" : null;
}

/** Decision log: leadership and the people who record decisions. */
export const canDecisions = (v: Viewer): boolean => v.role === "hr" ||
  v.role === "gm" || holds(v, "finance_officer");

export const canRecordDecision = (v: Viewer): boolean => !v.readOnly &&
  canDecisions(v);

/** Retention prompts: HR, and a manager for direct reports only. */
export const canRetention = (v: Viewer): boolean => v.role === "hr" ||
  v.role === "manager";

export const mayAnswerPulse = (v: Viewer): boolean => !v.readOnly &&
  v.role !== "it";

/** Reading the pulse and survey groups: HR, GM, managers. */
export const canReadGroups = (v: Viewer): boolean => v.role === "hr" ||
  v.role === "gm" || v.role === "manager";

/** The data room: finance enters and links; GM, HR and the chair read. */
export const canRoom = (v: Viewer): boolean => v.role !== "it" &&
  (office(v) || holds(v, "finance_officer") || holds(v, "auditor_readonly")
    || holds(v, "chairman_readonly"));

export const canRoomWrite = (v: Viewer): boolean => !v.readOnly &&
  (office(v) || holds(v, "finance_officer"));

/** The ESG report: HR, the GM, finance, the chairman and the auditor. */
export const canEsg = (v: Viewer): boolean => canRoom(v);

export const canAlumni = (v: Viewer): boolean => v.role === "hr" ||
  holds(v, "recruiter");

export const canSettings = (v: Viewer): boolean => !v.readOnly &&
  (v.role === "hr" || v.role === "gm");

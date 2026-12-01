import type { Role } from "../../demo/state";

/** Who may see a person's competency gaps (the gap is a judgement about
 * them, so it is not shown to every seat). */
export interface GapViewer {
  id: string;
  role: Role;
}

/**
 * Competency gaps are visible to HR and the General manager, to the
 * person themselves, and to their line manager. Nobody else: not IT, not
 * other employees, not managers of other teams. One rule shared by the
 * profile and the appraisal panel, so the two never drift apart.
 */
export function canSeeGaps(v: GapViewer, personId: string,
  managerOf: (id: string) => string | null): boolean {
  if (v.role === "hr" || v.role === "gm") return true;
  if (v.id === personId) return true;
  return managerOf(personId) === v.id;
}

import {
  accountsDue,
  CONTROLS_PACK,
  reviewSettings,
  sodFindings,
  sodRulesFromPack,
  type DueReason,
} from "@payroll/engine/controls";
import { accessUsers, AS_OF } from "@payroll/demo-data";
import type { DemoCompany } from "@payroll/demo-data";
import type { AccessData } from "./data";

/**
 * Adapter between the controls engine and the Access screens: reads the
 * users, roles and permissions already worked out in AccessData and
 * returns lists a screen can show. Read only: it changes nothing.
 */
export interface ConflictFinding {
  key: string;
  personId: string;
  name: string;
  ruleId: string;
  action: "WARN" | "BLOCK";
}

export interface DueFinding {
  userId: string;
  name: string;
  reason: DueReason;
  days: number;
}

export interface ControlsFindings {
  conflicts: ConflictFinding[];
  due: DueFinding[];
}

/** `keptIds`: users whose access was kept in this session's review. */
export function buildControls(d: AccessData, c: DemoCompany,
  keptIds: readonly string[] = [], today: string = AS_OF):
  ControlsFindings {
  const users = accessUsers(c);
  const rules = sodRulesFromPack(CONTROLS_PACK);
  const nameOf = (employeeId: string): string => d.names[employeeId] ?? "";
  const conflicts = sodFindings(users.map((u) => ({ id: u.id,
    rights: new Set(d.userPermissions[u.id] ?? []),
    roleIds: u.roleIds })), rules).map((f) => {
    const u = users.find((x) => x.id === f.personId)!;
    return { key: `${f.personId}:${f.ruleId}`, personId: f.personId,
      name: nameOf(u.employeeId), ruleId: f.ruleId, action: f.action };
  });
  const due = accountsDue(users.map((u) => ({ id: u.id,
    roleIds: u.roleIds, createdOn: u.createdOn,
    lastSignInOn: u.lastSignInAt,
    lastReviewedOn: keptIds.includes(u.id) ? today : d.review.on })),
  reviewSettings(CONTROLS_PACK), today).map((x) => {
    const u = users.find((y) => y.id === x.id)!;
    return { userId: x.id, name: nameOf(u.employeeId), reason: x.reason,
      days: x.days };
  });
  return { conflicts, due };
}

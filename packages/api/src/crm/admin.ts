import { CodedError } from "../coded-error";
import { appendAudit } from "../audit/audit";
import { assertManager } from "./access";
import type { Cx } from "./cx";
import { resolveTemplate, SHIPPED, saveSettings, loadSettings }
  from "./settings";

export async function settingsView(c: Cx) {
  const s = await loadSettings(c.tx, c.companyId);
  return { templateId: s.templateId, edits: s.edits,
    template: resolveTemplate(s.templateId, s.edits), shipped: SHIPPED };
}

export async function putSettings(c: Cx, templateId: string,
  edits: unknown) {
  assertManager(c.who);
  // Validates the shipped id, the edits and the merged template.
  resolveTemplate(templateId, edits);
  await saveSettings(c.tx, c.companyId, c.userId, c.at, templateId, edits);
  await appendAudit(c.tx, { companyId: c.companyId, at: c.at,
    actorUserId: c.userId, action: "crm.settings-saved",
    entityType: "crm-settings", entityId: c.companyId, data: {} });
  return settingsView({ ...c, tpl: resolveTemplate(templateId, edits) });
}

interface SeatRow { userId: string; role: "sales_manager" | "sales_rep" |
  "finance_read"; via: "seat" | "membership" }

export async function listSeats(c: Cx): Promise<SeatRow[]> {
  return c.tx.query<SeatRow>(
    `SELECT user_id AS "userId", 'sales_manager' AS role,
       'membership' AS via FROM memberships
     WHERE company_id = $1 AND role IN ('owner', 'hr')
       AND revoked_at IS NULL
     UNION ALL
     SELECT s.user_id, s.role, 'seat' FROM crm_seats s
     WHERE s.company_id = $1 AND s.role <> 'none'
     ORDER BY 1`, [c.companyId]);
}

export async function putSeat(c: Cx, userId: string,
  role: string | null): Promise<SeatRow[]> {
  assertManager(c.who);
  const [m] = await c.tx.query(
    `SELECT 1 FROM memberships WHERE company_id = $1 AND user_id = $2
       AND revoked_at IS NULL`, [c.companyId, userId]);
  if (m === undefined) {
    throw new CodedError("CRM_NOT_FOUND", "No such member");
  }
  await c.tx.query(
    `INSERT INTO crm_seats (company_id, user_id, role, set_by, set_at)
     VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (company_id, user_id) DO UPDATE SET role = $3,
       set_by = $4, set_at = $5`,
    [c.companyId, userId, role ?? "none", c.userId, c.at]);
  await appendAudit(c.tx, { companyId: c.companyId, at: c.at,
    actorUserId: c.userId, action: "crm.seat-set",
    entityType: "crm-seat", entityId: userId, data: {} });
  return listSeats(c);
}

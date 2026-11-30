import {
  CrmTemplate,
  CrmTemplateEdits,
  crmTemplateById,
  CRM_TEMPLATES,
} from "@payroll/contract";
import { CodedError } from "../coded-error";
import type { Db } from "../db/db";

/** The template a company that never chose one runs on. */
export const DEFAULT_TEMPLATE = "generic";

/** The shipped template with the client's edits laid on top. */
export function resolveTemplate(templateId: string, edits: unknown)
  : CrmTemplate {
  const base = crmTemplateById(templateId);
  if (base === undefined) {
    throw new CodedError("CRM_BAD_TEMPLATE", "No such shipped template");
  }
  const e = CrmTemplateEdits.nullable().safeParse(edits);
  if (!e.success) {
    throw new CodedError("CRM_BAD_TEMPLATE", "The edits are not valid");
  }
  const merged = { ...base, ...(e.data ?? {}) };
  const t = CrmTemplate.safeParse(merged);
  if (!t.success) {
    const why = t.error.issues.map((i) => i.message).slice(0, 3).join("; ");
    throw new CodedError("CRM_BAD_TEMPLATE",
      `The template with these edits does not hold together: ${why}`);
  }
  return t.data;
}

interface SettingsRow {
  template_id: string;
  edits: unknown;
}

export async function loadSettings(tx: Db, companyId: string)
  : Promise<{ templateId: string; edits: CrmTemplateEdits | null }> {
  const [r] = await tx.query<SettingsRow>(
    `SELECT template_id, edits FROM crm_settings WHERE company_id = $1`,
    [companyId]);
  if (r === undefined) return { templateId: DEFAULT_TEMPLATE, edits: null };
  return { templateId: r.template_id,
    edits: r.edits === null ? null : r.edits as CrmTemplateEdits };
}

export async function loadTemplate(tx: Db, companyId: string)
  : Promise<CrmTemplate> {
  const s = await loadSettings(tx, companyId);
  return resolveTemplate(s.templateId, s.edits);
}

export async function saveSettings(tx: Db, companyId: string,
  userId: string, at: string, templateId: string, edits: unknown)
  : Promise<void> {
  await tx.query(
    `INSERT INTO crm_settings (company_id, template_id, edits, updated_by,
       updated_at) VALUES ($1, $2, $3::jsonb, $4, $5)
     ON CONFLICT (company_id) DO UPDATE SET template_id = $2,
       edits = $3::jsonb, updated_by = $4, updated_at = $5`,
    [companyId, templateId, edits === null ? null : JSON.stringify(edits),
      userId, at]);
}

export const SHIPPED = CRM_TEMPLATES.map((t) => ({ id: t.id,
  name: t.name }));

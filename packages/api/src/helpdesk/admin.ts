import {
  HELPDESK_PRIORITIES,
  type HelpdeskAuditLine,
  type HelpdeskPolicySave,
  type HelpdeskQueueSave,
  type HelpdeskSettings,
} from "@payroll/contract";
import { CodedError } from "../coded-error";
import { assertManager, assertViewer } from "./access";
import { audit, loadSettings, type Cx } from "./cx";
import {
  allMembers,
  loadPolicies,
  loadPolicy,
  loadQueue,
  loadQueues,
} from "./rows";
import { clean } from "./text";

export async function listQueues(c: Cx) {
  assertViewer(c.who);
  return loadQueues(c.tx, c.companyId, c.who.seat === "it");
}

export async function listPolicies(c: Cx) {
  assertViewer(c.who);
  return loadPolicies(c.tx, c.companyId, c.who.seat === "it");
}

const words = (w: { en: string; ar: string }, max: number) =>
  ({ en: clean(w.en, max), ar: clean(w.ar, max) });

/** Lower case, trimmed, no repeats, at most 30. */
const keywordsOf = (ks: readonly string[]): string[] =>
  [...new Set(ks.map((k) => clean(k, 30).toLowerCase())
    .filter((k) => k !== ""))].slice(0, 30);

async function checkQueue(c: Cx, i: HelpdeskQueueSave): Promise<void> {
  if (clean(i.name.en, 60) === "") {
    throw new CodedError("HELPDESK_BAD_QUEUE", "A queue needs a name");
  }
  if (!i.members.includes(i.lead)) {
    throw new CodedError("HELPDESK_BAD_QUEUE",
      "The lead must be one of the members");
  }
  if (!await allMembers(c.tx, c.companyId, i.members)) {
    throw new CodedError("HELPDESK_NOT_MEMBER",
      "Every member must belong to this company");
  }
  const [p] = await c.tx.query(
    `SELECT 1 FROM helpdesk_policies WHERE company_id = $1 AND id = $2`,
    [c.companyId, i.policyId]);
  if (p === undefined) {
    throw new CodedError("HELPDESK_BAD_POLICY", "No such service policy");
  }
}

export async function saveQueue(c: Cx, id: string | null,
  i: HelpdeskQueueSave) {
  assertManager(c.who);
  await checkQueue(c, i);
  const members = [...new Set(i.members)];
  const name = words(i.name, 60);
  if (id === null) {
    id = c.newId();
    await c.tx.query(
      `INSERT INTO helpdesk_queues (id, company_id, name_en, name_ar, kind,
         members, lead, auto, policy_id, keywords, created_by, created_at,
         updated_at)
       VALUES ($1, $2, $3, $4, $5, $6::uuid[], $7, $8, $9, $10::text[],
         $11, $12, $12)`,
      [id, c.companyId, name.en, name.ar, i.kind, members, i.lead, i.auto,
        i.policyId, keywordsOf(i.keywords), c.userId, c.at]);
    await audit(c, "queue-created", null);
  } else {
    const old = await loadQueue(c.tx, c.companyId, id);
    if (old.kind !== i.kind) {
      const [t] = await c.tx.query(
        `SELECT 1 FROM helpdesk_tickets WHERE company_id = $1
           AND queue_id = $2 LIMIT 1`, [c.companyId, id]);
      if (t !== undefined) {
        throw new CodedError("HELPDESK_QUEUE_KIND",
          "A queue that holds tickets keeps its kind");
      }
    }
    await c.tx.query(
      `UPDATE helpdesk_queues SET name_en = $3, name_ar = $4, kind = $5,
         members = $6::uuid[], lead = $7, auto = $8, policy_id = $9,
         keywords = $10::text[], updated_at = $11
       WHERE company_id = $1 AND id = $2`,
      [c.companyId, id, name.en, name.ar, i.kind, members, i.lead, i.auto,
        i.policyId, keywordsOf(i.keywords), c.at]);
    await audit(c, "queue-saved", null);
  }
  return loadQueue(c.tx, c.companyId, id);
}

function checkTargets(i: HelpdeskPolicySave): void {
  const ok = HELPDESK_PRIORITIES.every((k) => {
    const t = i.targets[k];
    return t.firstMin > 0 && t.resolveMin >= t.firstMin;
  });
  if (!ok || clean(i.name.en, 60) === "") {
    throw new CodedError("HELPDESK_BAD_POLICY", "Each priority needs a " +
      "first response target, and a resolution target no shorter");
  }
}

export async function savePolicy(c: Cx, id: string | null,
  i: HelpdeskPolicySave) {
  assertManager(c.who);
  checkTargets(i);
  const name = words(i.name, 60);
  if (id === null) {
    id = c.newId();
    await c.tx.query(
      `INSERT INTO helpdesk_policies (id, company_id, name_en, name_ar,
         calendar, targets, created_by, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7, $8, $8)`,
      [id, c.companyId, name.en, name.ar, i.calendar,
        JSON.stringify(i.targets), c.userId, c.at]);
    await audit(c, "policy-created", null);
  } else {
    await loadPolicy(c.tx, c.companyId, id);
    await c.tx.query(
      `UPDATE helpdesk_policies SET name_en = $3, name_ar = $4,
         calendar = $5, targets = $6::jsonb, updated_at = $7
       WHERE company_id = $1 AND id = $2`,
      [c.companyId, id, name.en, name.ar, i.calendar,
        JSON.stringify(i.targets), c.at]);
    await audit(c, "policy-saved", null);
  }
  return loadPolicy(c.tx, c.companyId, id);
}

export function getSettings(c: Cx): HelpdeskSettings {
  assertViewer(c.who);
  return c.settings;
}

export async function putSettings(c: Cx, i: HelpdeskSettings) {
  assertManager(c.who);
  if (i.startMin >= i.endMin) {
    throw new CodedError("HELPDESK_BAD_SETTINGS",
      "The desk must open before it closes");
  }
  const days = [...new Set(i.workDays)].sort((a, b) => a - b);
  await c.tx.query(
    `INSERT INTO helpdesk_settings (company_id, work_days, start_min,
       end_min, warn_pct, updated_by, updated_at)
     VALUES ($1, $2::int[], $3, $4, $5, $6, $7)
     ON CONFLICT (company_id) DO UPDATE SET work_days = $2::int[],
       start_min = $3, end_min = $4, warn_pct = $5, updated_by = $6,
       updated_at = $7`,
    [c.companyId, days, i.startMin, i.endMin, i.warnPct, c.userId, c.at]);
  await audit(c, "settings-saved", null);
  return loadSettings(c.tx, c.companyId);
}

/** The audit trail: managers and read-only seats. */
export async function listAudit(c: Cx, ticketId: string | undefined)
  : Promise<HelpdeskAuditLine[]> {
  if (c.who.seat !== "manager" && c.who.seat !== "read") {
    throw new CodedError("HELPDESK_MANAGER_ONLY",
      "Only a manager or a read-only seat reads the audit trail");
  }
  return c.tx.query<HelpdeskAuditLine>(
    `SELECT id, created_at AS "at", by_user AS "by", action,
       ticket_id AS "ticketId" FROM helpdesk_audit
     WHERE company_id = $1 AND ($2::uuid IS NULL OR ticket_id = $2)
     ORDER BY created_at DESC, seq DESC LIMIT 500`,
    [c.companyId, ticketId ?? null]);
}

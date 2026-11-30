import type {
  WarningRule,
  WarningRung,
  WarningSettings,
  WarningSettingsPut,
  WarningTemplate,
} from "@payroll/contract";
import { SUSPENSION_MAX_DAYS, SUSPENSION_SOURCE } from "@payroll/engine";
import type { Db } from "../db/db";
import { ApiError } from "../http/errors";

/** Example values, every rule off: the client's own regulation sets them. */
export const DEFAULT_WARNING_RULES: WarningRule[] = [
  { id: "late", enabled: false, threshold: 3, windowDays: 30 },
  { id: "absence", enabled: false, threshold: 1, windowDays: 30 },
  { id: "short", enabled: false, threshold: 3, windowDays: 30 },
];

interface Row {
  version: number; rules: WarningRule[]; ladder: WarningRung[];
  ladder_days: number; standard_minutes: number; discover_days: number;
  impose_days: number;
  templates: { caution: WarningTemplate | null;
    warning: WarningTemplate | null };
  updated_by: string; updated_at: string;
}

interface LimitRow {
  deduction_cap_days: number | null;
  deduction_cap_percent: string | number | null;
  version: number; entered_by: string; entered_at: string;
}

const DEFAULTS = { rules: DEFAULT_WARNING_RULES,
  ladder: ["caution", "warning", "warning"] as WarningRung[],
  ladderDays: 365, standardMinutes: 480, discoverDays: 30,
  imposeDays: 60, templates: { caution: null, warning: null } };

/** The company's settings, or the prepared example values (version 0). */
export async function loadWarningSettings(tx: Db, companyId: string):
  Promise<WarningSettings> {
  const [r] = await tx.query<Row>(
    "SELECT * FROM warning_settings WHERE company_id = $1", [companyId]);
  const [l] = await tx.query<LimitRow>(
    "SELECT * FROM warning_sanction_limits WHERE company_id = $1",
    [companyId]);
  const cap = { capDays: l?.deduction_cap_days ?? null,
    capPercent: l?.deduction_cap_percent == null ? null
      : Number(l.deduction_cap_percent) };
  const entered = cap.capDays !== null || cap.capPercent !== null;
  const base = r === undefined ? { ...DEFAULTS, version: 0,
    updatedBy: null, updatedAt: null } : { rules: r.rules,
    ladder: r.ladder, ladderDays: r.ladder_days,
    standardMinutes: r.standard_minutes, discoverDays: r.discover_days,
    imposeDays: r.impose_days, templates: r.templates,
    version: r.version, updatedBy: r.updated_by,
    updatedAt: r.updated_at };
  return { ...base, deduction: { status: entered ? "entered"
    : "asked-for", cap, version: l?.version ?? 0,
  enteredBy: l?.entered_by ?? null, enteredAt: l?.entered_at ?? null },
  suspension: { maxDays: SUSPENSION_MAX_DAYS,
    source: SUSPENSION_SOURCE } };
}

const same = (a: unknown, b: unknown): boolean =>
  JSON.stringify(a) === JSON.stringify(b);

/** What a save changed: setting names only, never values. */
export interface SettingsSaved { settings: WarningSettings;
  rulesChanged: boolean; capChanged: boolean }

/**
 * Saves the rules, ladder and wording as the next numbered version, and
 * the deduction cap HR entered (who and when are kept; only the
 * structural bounds are checked). A stale `expectedVersion` is refused.
 */
export async function saveWarningSettings(tx: Db, companyId: string,
  userId: string, at: string, b: WarningSettingsPut):
  Promise<SettingsSaved> {
  await tx.query(
    `INSERT INTO warning_counters (company_id, last_number)
     VALUES ($1, 0) ON CONFLICT (company_id) DO NOTHING`, [companyId]);
  // The counter row serialises everything that changes one company's
  // warnings, so two saves cannot both pass the version check.
  await tx.query("SELECT 1 FROM warning_counters WHERE company_id = $1 " +
    "FOR UPDATE", [companyId]);
  const cur = await loadWarningSettings(tx, companyId);
  if (cur.version !== b.expectedVersion) {
    throw new ApiError("WARNING_SETTINGS_CHANGED");
  }
  if (b.rules.some((r) => r.enabled && r.threshold < 1)) {
    throw new ApiError("WARNING_SETTINGS_INVALID");
  }
  const rulesChanged = cur.version === 0 || !same(
    [b.rules, b.ladder, b.ladderDays, b.standardMinutes, b.discoverDays,
      b.imposeDays, b.templates],
    [cur.rules, cur.ladder, cur.ladderDays, cur.standardMinutes,
      cur.discoverDays, cur.imposeDays, cur.templates]);
  if (rulesChanged) {
    await tx.query(
      `INSERT INTO warning_settings (company_id, version, rules, ladder,
         ladder_days, standard_minutes, discover_days, impose_days,
         templates, updated_by, updated_at)
       VALUES ($1, 1, $2::jsonb, $3::jsonb, $4, $5, $6, $7, $8::jsonb,
         $9, $10)
       ON CONFLICT (company_id) DO UPDATE SET
         version = warning_settings.version + 1, rules = $2::jsonb,
         ladder = $3::jsonb, ladder_days = $4, standard_minutes = $5,
         discover_days = $6, impose_days = $7, templates = $8::jsonb,
         updated_by = $9, updated_at = $10`,
      [companyId, JSON.stringify(b.rules), JSON.stringify(b.ladder),
        b.ladderDays, b.standardMinutes, b.discoverDays, b.imposeDays,
        JSON.stringify(b.templates), userId, at]);
  }
  const cap = b.deductionCap;
  const capChanged = cap !== undefined &&
    !same(cap, cur.deduction.cap);
  if (cap !== undefined && capChanged) {
    await tx.query(
      `INSERT INTO warning_sanction_limits (company_id,
         deduction_cap_days, deduction_cap_percent, version, entered_by,
         entered_at) VALUES ($1, $2, $3, 1, $4, $5)
       ON CONFLICT (company_id) DO UPDATE SET
         deduction_cap_days = $2, deduction_cap_percent = $3,
         version = warning_sanction_limits.version + 1,
         entered_by = $4, entered_at = $5`,
      [companyId, cap.capDays, cap.capPercent, userId, at]);
  }
  return { settings: await loadWarningSettings(tx, companyId),
    rulesChanged, capChanged };
}

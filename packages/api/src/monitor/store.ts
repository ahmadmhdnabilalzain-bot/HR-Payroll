/**
 * Where error reports, alert rule sets and fired alerts live: a port
 * with two implementations, PostgreSQL (`sqlMonitorStore`, row-level
 * security by company, migration 2093) and memory (`memoryMonitorStores`,
 * for tests and the service's own unit tests). Append only: nothing is
 * updated or deleted.
 */
import type { AlertRule } from "@payroll/contract";
import type { ErrorReport } from "@payroll/monitor";
import type { Db } from "../db/db";

export interface StoredReport extends ErrorReport {
  id: string;
  receivedAt: string;
}

export interface RuleSetRow {
  version: number;
  rules: AlertRule[];
  signedBy: string;
  signedAt: string;
}

export interface StoredAlert {
  id: string;
  reportId: string;
  ruleId: string;
  ruleVersion: number;
  fingerprint: string;
  reason: "threshold" | "new";
  notify: { kind: "seat" | "role"; id: string };
  total: number;
  at: string;
}

/** One company's monitoring records. */
export interface MonitorStore {
  addReport(r: StoredReport): Promise<void>;
  /** Every report, or one fingerprint's, oldest first. */
  reports(fingerprint?: string): Promise<StoredReport[]>;
  /** The newest signed rule set, or null before the first. */
  ruleSet(): Promise<RuleSetRow | null>;
  addRuleSet(row: RuleSetRow): Promise<void>;
  addAlerts(alerts: readonly StoredAlert[]): Promise<void>;
  alerts(): Promise<StoredAlert[]>;
}

/** Opens a company's store inside the request's transaction. */
export type MonitorStores = (tx: Db, companyId: string) => MonitorStore;

interface ReportRow {
  id: string; fingerprint: string; message: string; route: string;
  release: string; tenant_tag: string; user_hash: string; seat: string;
  at: string; count: number; received_at: string;
}

const toReport = (r: ReportRow): StoredReport => ({ id: r.id,
  fingerprint: r.fingerprint, message: r.message, route: r.route,
  release: r.release, tenant: r.tenant_tag, userHash: r.user_hash,
  seat: r.seat, at: r.at, count: Number(r.count),
  receivedAt: r.received_at });

/** The PostgreSQL store (the request runs as payroll_app, RLS on). */
export const sqlMonitorStore: MonitorStores = (tx, co) => ({
  async addReport(r) {
    await tx.query(
      `INSERT INTO monitor_error_reports (id, company_id, fingerprint,
         message, route, release, tenant_tag, user_hash, seat, at, count,
         received_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
      [r.id, co, r.fingerprint, r.message, r.route, r.release, r.tenant,
        r.userHash, r.seat, r.at, r.count, r.receivedAt]);
  },
  async reports(fingerprint) {
    const rows = await tx.query<ReportRow>(
      `SELECT id, fingerprint, message, route, release, tenant_tag,
         user_hash, seat, at, count, received_at
       FROM monitor_error_reports
       WHERE company_id = $1 AND ($2::text IS NULL OR fingerprint = $2)
       ORDER BY at, id`, [co, fingerprint ?? null]);
    return rows.map(toReport);
  },
  async ruleSet() {
    const [r] = await tx.query<{ version: number; rules: AlertRule[];
      signed_by: string; signed_at: string }>(
      `SELECT version, rules, signed_by, signed_at
       FROM monitor_alert_rule_sets WHERE company_id = $1
       ORDER BY version DESC LIMIT 1`, [co]);
    return r === undefined ? null : { version: Number(r.version),
      rules: r.rules, signedBy: r.signed_by, signedAt: r.signed_at };
  },
  async addRuleSet(row) {
    await tx.query(
      `INSERT INTO monitor_alert_rule_sets (company_id, version, rules,
         signed_by, signed_at) VALUES ($1, $2, $3, $4, $5)`,
      [co, row.version, JSON.stringify(row.rules), row.signedBy,
        row.signedAt]);
  },
  async addAlerts(alerts) {
    for (const a of alerts) {
      await tx.query(
        `INSERT INTO monitor_alerts (id, company_id, report_id, rule_id,
           rule_version, fingerprint, reason, notify_kind, notify_id,
           total, at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
        [a.id, co, a.reportId, a.ruleId, a.ruleVersion, a.fingerprint,
          a.reason, a.notify.kind, a.notify.id, a.total, a.at]);
    }
  },
  async alerts() {
    const rows = await tx.query<{ id: string; report_id: string;
      rule_id: string; rule_version: number; fingerprint: string;
      reason: "threshold" | "new"; notify_kind: "seat" | "role";
      notify_id: string; total: number; at: string }>(
      `SELECT id, report_id, rule_id, rule_version, fingerprint, reason,
         notify_kind, notify_id, total, at
       FROM monitor_alerts WHERE company_id = $1 ORDER BY at, id`, [co]);
    return rows.map((r) => ({ id: r.id, reportId: r.report_id,
      ruleId: r.rule_id, ruleVersion: Number(r.rule_version),
      fingerprint: r.fingerprint, reason: r.reason,
      notify: { kind: r.notify_kind, id: r.notify_id },
      total: Number(r.total), at: r.at }));
  },
});

interface Company {
  reports: StoredReport[];
  sets: RuleSetRow[];
  alerts: StoredAlert[];
}

/**
 * The memory store: one record per company, so a test sees the same
 * separation row-level security gives. Copies in and out.
 */
export function memoryMonitorStores(): MonitorStores & {
  dump(companyId: string): Company;
} {
  const all = new Map<string, Company>();
  const of = (co: string): Company => {
    let c = all.get(co);
    if (c === undefined) {
      c = { reports: [], sets: [], alerts: [] };
      all.set(co, c);
    }
    return c;
  };
  const copy = <T>(v: T): T => structuredClone(v);
  const open: MonitorStores = (_tx, co) => ({
    async addReport(r) {
      if (of(co).reports.some((x) => x.id === r.id)) {
        throw new Error(`report ${r.id} exists`);
      }
      of(co).reports.push(copy(r));
    },
    async reports(fingerprint) {
      return copy(of(co).reports.filter((r) => fingerprint === undefined ||
        r.fingerprint === fingerprint).sort((a, b) =>
        a.at.localeCompare(b.at) || a.id.localeCompare(b.id)));
    },
    async ruleSet() {
      const s = of(co).sets;
      return s.length === 0 ? null : copy(s[s.length - 1]!);
    },
    async addRuleSet(row) {
      if (of(co).sets.some((s) => s.version === row.version)) {
        throw new Error(`rule set ${row.version} exists`);
      }
      of(co).sets.push(copy(row));
    },
    async addAlerts(alerts) {
      of(co).alerts.push(...copy([...alerts]));
    },
    async alerts() {
      return copy(of(co).alerts);
    },
  });
  return Object.assign(open, { dump: (co: string) => copy(of(co)) });
}

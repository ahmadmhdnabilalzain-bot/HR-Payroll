import type { ExpenseGroupRead } from "@payroll/contract";
import {
  EXPENSE_GROUPS,
  EXPENSE_MAP_DEFS,
  isExpenseGroup,
  resolveExpenseMap,
  validateExpenseMap,
  withGroupAccounts,
} from "@payroll/engine";
import { appendAudit } from "../audit/audit";
import { CodedError } from "../coded-error";
import type { Db } from "../db/db";
import { categoryOverrides } from "./expense-claim-posting";
import type { Stamp } from "./grants";
import { assertGrant, type Principal } from "./principal";

/**
 * The company's account per group of expense categories (LEDGER 24bn).
 * One row per entity and group; no row, or a row with no account, leaves
 * each category on the account the map starts it on. Changing a group
 * needs the `manage-coa` grant and is audited; it applies to claims
 * signed off after it (a claim keeps the account sealed in its event).
 */
interface Row {
  group_code: string;
  account_code: string | null;
  set_by: string;
  set_at: string;
}

const iso = (t: string) => new Date(t).toISOString();

const nameOf = (code: string) =>
  EXPENSE_MAP_DEFS.find((d) => d.code === code)!;

export async function listExpenseGroups(tx: Db, p: Principal, at: string)
  : Promise<ExpenseGroupRead[]> {
  const rows = await tx.query<Row>(
    `SELECT group_code, account_code, set_by, set_at
     FROM expense_group_accounts WHERE company_id = $1 AND entity_id = $2`,
    [p.companyId, p.entityId]);
  const by = new Map(rows.map((r) => [r.group_code, r]));
  const set = Object.fromEntries(rows.flatMap((r) => r.account_code === null
    ? [] : [[r.group_code, r.account_code]]));
  const overrides = withGroupAccounts(set,
    await categoryOverrides(tx, p.companyId));
  const day = at.slice(0, 10);
  return EXPENSE_GROUPS.map((g) => {
    const r = by.get(g.code);
    return { code: g.code, name: g.en, nameAr: g.ar,
      account: r?.account_code ?? null, setBy: r?.set_by ?? null,
      setAt: r === undefined ? null : iso(r.set_at),
      categories: g.categories.map((c) => ({ code: c, name: nameOf(c).en,
        nameAr: nameOf(c).ar,
        defaultAccount: resolveExpenseMap(c, day).account,
        account: resolveExpenseMap(c, day, overrides).account })) };
  });
}

async function checkAccount(tx: Db, p: Principal, group: string,
  account: string): Promise<void> {
  const rows = await tx.query<{ code: string; type: string; class: string;
    active: boolean }>(
    `SELECT code, type, class, active FROM ledger_accounts
     WHERE company_id = $1 AND entity_id = $2 AND code = $3`,
    [p.companyId, p.entityId, account]);
  const accounts = new Map(rows.map((r) => [r.code, { type: r.type,
    class: r.class, active: r.active }]));
  const first = EXPENSE_GROUPS.find((g) => g.code === group)!.categories[0]!;
  const issues = validateExpenseMap({ [`map.${first}.account`]: account },
    { accounts, taxCodes: new Set() });
  if (issues.length > 0) {
    throw new CodedError("EXPENSE_GROUP_ACCOUNT",
      "The account cannot take expense claims", { issue: issues[0]!.code });
  }
}

/** Sets (or, with null, clears) a group's account; returns its new view. */
export async function setExpenseGroupAccount(tx: Db, p: Principal,
  s: Stamp, group: string, account: string | null)
  : Promise<ExpenseGroupRead> {
  assertGrant(p, "manage-coa");
  if (!isExpenseGroup(group)) {
    throw new CodedError("EXPENSE_GROUP_ACCOUNT", "No such group",
      { issue: "GROUP_UNKNOWN" });
  }
  if (account !== null) await checkAccount(tx, p, group, account);
  const [cur] = await tx.query<{ account_code: string | null }>(
    `SELECT account_code FROM expense_group_accounts
     WHERE company_id = $1 AND entity_id = $2 AND group_code = $3`,
    [p.companyId, p.entityId, group]);
  if ((cur?.account_code ?? null) !== account) {
    await tx.query(
      `INSERT INTO expense_group_accounts (company_id, entity_id,
         group_code, account_code, set_by, set_at)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (company_id, entity_id, group_code)
       DO UPDATE SET account_code = EXCLUDED.account_code,
         set_by = EXCLUDED.set_by, set_at = EXCLUDED.set_at`,
      [p.companyId, p.entityId, group, account, p.userId, s.at]);
    await appendAudit(tx, { companyId: p.companyId, at: s.at,
      actorUserId: p.userId, action: "ledger.expense-group-account-set",
      entityType: "ledger-entity", entityId: p.entityId,
      data: { expenseGroup: group,
        fromAccountCode: cur?.account_code ?? "none",
        toAccountCode: account ?? "none" } });
  }
  return (await listExpenseGroups(tx, p, s.at)).find((g) =>
    g.code === group)!;
}

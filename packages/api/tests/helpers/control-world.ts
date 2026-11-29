import { randomUUID } from "node:crypto";
import type { FinanceGrant } from "@payroll/contract";
import { loadPrincipal, type Principal } from "../../src/ledger/principal";
import type { Stamp } from "../../src/ledger/grants";
import { AT, openWorld, type World } from "./journal-world";
import { COMPANY_A, USER_A, type DbPair } from "./test-db";

export interface Person {
  id: string;
  /** The principal for this person on company A's entity. */
  as: <T>(fn: (tx: import("../../src/db/db").Db, p: Principal,
    s: Stamp) => Promise<T>, o?: { mfa?: boolean; at?: string }) => Promise<T>;
}

export interface ControlWorld extends World {
  entityId: string;
  /** The seeded owner of company A. */
  owner: Person;
  person: (tag: string, role?: string, kind?: string) => Promise<Person>;
  /** Gives an active grant straight in the table (setup, not the flow). */
  give: (p: Person, ...grants: FinanceGrant[]) => Promise<void>;
}

export const stamp = (at = AT): Stamp => ({ at, newId: () => randomUUID() });

/** Company A with its owner and any number of other users. */
export async function openControlWorld(open: () => Promise<DbPair>)
  : Promise<ControlWorld> {
  const w = await openWorld(open);
  const entityId = w.entity[COMPANY_A]!;
  let n = 0;
  const make = (id: string): Person => ({ id,
    as: (fn, o = {}) => w.as(COMPANY_A, id, async (tx) => {
      const at = o.at ?? AT;
      const p = await loadPrincipal(tx, { companyId: COMPANY_A, entityId,
        userId: id, mfa: o.mfa ?? false, now: at });
      return fn(tx, p, stamp(at));
    }) });
  const person = async (tag: string, role = "hr", kind = "human") => {
    const id = `00000000-0000-4000-8000-0000000c${String(++n).padStart(4,
      "0")}`;
    await w.admin.query(
      `INSERT INTO users (id, email, display_name, password_hash, kind,
         created_at) VALUES ($1, $2, $3, 'x', $4, $5)`,
      [id, `${tag}${n}@example.com`, tag, kind, AT]);
    await w.admin.query(
      `INSERT INTO memberships (company_id, user_id, role, created_at)
       VALUES ($1, $2, $3, $4)`, [COMPANY_A, id, role, AT]);
    if (kind === "service") {
      await w.admin.query(
        `INSERT INTO finance_posting_workers (company_id, user_id, set_by,
           set_at) VALUES ($1, $2, $3, $4)`, [COMPANY_A, id, USER_A, AT]);
    }
    return make(id);
  };
  const give = async (p: Person, ...grants: FinanceGrant[]) => {
    for (const g of grants) {
      const id = randomUUID();
      await w.admin.query(
        `INSERT INTO finance_grants (id, company_id, entity_id, user_id,
           grant_name, expires_at, proposed_by, proposed_at)
         VALUES ($1, $2, $3, $4, $5, '2027-01-01T00:00:00Z', $6, $7)`,
        [id, COMPANY_A, entityId, p.id, g, randomUUID(), AT]);
      await w.admin.query(
        `UPDATE finance_grants SET status = 'active', decided_by = $2,
           decided_at = $3, step_up_checked = true WHERE id = $1`,
        [id, randomUUID(), AT]);
    }
  };
  return { ...w, entityId, owner: make(USER_A), person, give };
}

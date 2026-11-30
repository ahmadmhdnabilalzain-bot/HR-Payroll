import type { Res } from "./test-app";

type Hitter = (id: string, token: string | null, company: string | null,
  params?: Record<string, string>, body?: unknown,
  extra?: { query?: string; headers?: Record<string, string> })
  => Promise<Res>;

/** One call to each expense-in-ledger route (24bn). */
export async function expenseLedgerFlow(hit: Hitter, entity: string,
  c: string, owner: string): Promise<void> {
  const query = `?entityId=${entity}`;
  await hit("listExpenseGroupAccounts", owner, c, {}, undefined, { query });
  await hit("setExpenseGroupAccount", owner, c, { group: "travel" },
    { entityId: entity, account: "6620" });
  await hit("listExpenseClaimLedger", owner, c, {}, undefined, { query });
}

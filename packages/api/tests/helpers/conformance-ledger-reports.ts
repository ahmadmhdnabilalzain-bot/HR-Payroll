import type { Res } from "./test-app";

type Hitter = (id: string, token: string | null, company: string | null,
  params?: Record<string, string>, body?: unknown,
  extra?: { query?: string; headers?: Record<string, string> })
  => Promise<Res>;

/**
 * One call to every finance report route (slice D), as JSON and as a
 * CSV file (the conformance suite wants both of a csv-optional route),
 * and the letterhead document.
 */
export async function reportsFlow(hit: Hitter, entity: string, c: string,
  owner: string): Promise<void> {
  const base = `?entityId=${entity}&to=2030-12-31`;
  const calls: [string, string][] = [
    ["ledgerTrialBalance", ""],
    ["ledgerGeneralLedger", "&accountCode=5010&limit=5"],
    ["ledgerByDimension", "&dimension=department"],
    ["ledgerProfitAndLoss", ""],
    ["ledgerBalanceSheet", ""],
    ["ledgerCashView", ""],
    ["ledgerCloseChecklist", "&period=2026-03"],
  ];
  for (const [id, extra] of calls) {
    await hit(id, owner, c, {}, undefined, { query: base + extra });
    await hit(id, owner, c, {}, undefined,
      { query: `${base}${extra}&format=csv` });
  }
  await hit("ledgerReportDocument", owner, c, { report: "trial-balance" },
    undefined, { query: base });
}

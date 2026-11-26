import type { Res } from "./test-app";

type Hitter = (id: string, token: string | null, company: string | null,
  params?: Record<string, string>, body?: unknown,
  extra?: { query?: string; headers?: Record<string, string> })
  => Promise<Res>;

/**
 * Plan 11 Task 2 in the conformance flow, before the run is approved:
 * a contract figure that differs from the salary gives one review
 * finding, and every review finding is acknowledged.
 */
export async function gateFlow(hit: Hitter, owner: string, c: string,
  runId: string, employeeId: string): Promise<void> {
  await hit("getPayRunGate", owner, c, { id: runId });
  await hit("createContractSalary", owner, c, { id: employeeId },
    { basic: "1.00", total: "1.00", effectiveFrom: "2026-01-01",
      source: "other" });
  await hit("listContractSalaries", owner, c, { id: employeeId });
  const g = await hit("getPayRunGate", owner, c, { id: runId });
  for (const f of g.body.findings) {
    if (f.severity !== "review" || f.acknowledged !== null) continue;
    await hit("acknowledgeGateFinding", owner, c, { id: runId },
      { fingerprint: f.fingerprint, note: "conformance" });
  }
  await hit("replayPayRun", owner, c, { id: runId },
    { change: { kind: "raise", bps: 500 } });
}

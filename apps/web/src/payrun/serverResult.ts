import { fils, type Fils } from "@payroll/engine";
import { demoRunRecords } from "@payroll/demo-data/run-records";
import { computePayRun } from "../../../../packages/api/src/payroll/compute";

/**
 * The server's pay run for the sample company, read from the same
 * stored records the API loads (packages/demo-data run-records.ts) and
 * computed by the API's own pure function (`computePayRun`, the one the
 * server's createPayRun calls). Nothing here is a copy of a figure: the
 * demo has no server, so the browser runs the server's computation on
 * the server's inputs, and the screen compares it with what the demo
 * itself worked out (apps/web/src/demo/data).
 */
export interface ServerRun {
  gross: Fils;
  net: Fils;
  /** Net of people held out of the file (no payment account). */
  heldNet: Fils;
  /** What the salary file pays: net less held. */
  fileNet: Fils;
  /** Each person's salary net, by employee id. */
  byEmployee: ReadonlyMap<string, Fils>;
  /** Problems the server would stop on (empty for the sample). */
  problems: number;
}

let memo: ServerRun | null = null;

export function serverRun(): ServerRun {
  if (memo !== null) return memo;
  const out = computePayRun(demoRunRecords());
  const byEmployee = new Map(out.payslips.map((p) =>
    [p.employeeId, p.salaryNet] as const));
  const sum = (xs: Iterable<bigint>) =>
    fils([...xs].reduce((n, x) => n + x, 0n));
  const net = sum(byEmployee.values());
  const heldNet = sum(out.payslips.filter((p) => p.held !== null)
    .map((p) => p.salaryNet));
  memo = { gross: out.gross, net, heldNet, fileNet: fils(net - heldNet),
    byEmployee, problems: out.problems.length + out.uncomputed.length };
  return memo;
}

export interface Delta {
  id: string;
  name: string;
  web: Fils;
  server: Fils | null;
}

export interface Parity {
  agrees: boolean;
  /** Server net minus the demo's net. */
  netDelta: bigint;
  /** Everyone whose figure differs (or is missing on one side). */
  deltas: Delta[];
  checked: number;
}

/**
 * The demo's run (people with their net, and the run total) against
 * the server's. A person on one side only counts as a difference.
 */
export function compareRuns(web: { net: Fils; people: readonly
  { id: string; name: string; net: Fils }[] },
server: ServerRun = serverRun()): Parity {
  const deltas: Delta[] = [];
  for (const p of web.people) {
    const s = server.byEmployee.get(p.id) ?? null;
    if (s !== p.net) deltas.push({ id: p.id, name: p.name, web: p.net,
      server: s });
  }
  const known = new Set(web.people.map((p) => p.id));
  for (const [id, s] of server.byEmployee) {
    if (!known.has(id)) deltas.push({ id, name: id, web: fils(0n),
      server: s });
  }
  const netDelta = server.net - web.net;
  return { agrees: deltas.length === 0 && netDelta === 0n &&
    server.problems === 0, netDelta, deltas, checked: web.people.length };
}

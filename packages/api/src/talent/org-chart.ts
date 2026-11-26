import type { BrokenLink, OrgChart, OrgNode } from "@payroll/contract";

/** One employee as the org chart reads it. Pure module. */
export interface OrgRow {
  employeeId: string;
  fullName: string;
  fullNameAr: string | null;
  jobTitle: string;
  departmentId: string | null;
  departmentName: string | null;
  managerId: string | null;
  active: boolean;
}

type Tree = Omit<OrgChart, "asOf">;

/** Steps 1 and 2: each active row's manager, or null with a link. */
function managersOf(rows: OrgRow[], broken: BrokenLink[]) {
  const byId = new Map(rows.map((r) => [r.employeeId, r]));
  const mgr = new Map<string, string | null>();
  for (const r of rows.filter((x) => x.active)) {
    const m = r.managerId === null ? undefined : byId.get(r.managerId);
    if (r.managerId !== null && m === undefined) {
      broken.push({ employeeId: r.employeeId, managerId: r.managerId,
        reason: "manager-missing" });
    } else if (r.managerId !== null && !m!.active) {
      broken.push({ employeeId: r.employeeId, managerId: r.managerId,
        reason: "manager-left" });
    }
    mgr.set(r.employeeId, m?.active === true ? r.managerId : null);
  }
  return mgr;
}

/** Step 3: walk up from every node; each cycle breaks at its min id. */
function breakCycles(mgr: Map<string, string | null>,
  broken: BrokenLink[]): void {
  const done = new Set<string>();
  for (const start of [...mgr.keys()].sort()) {
    const path: string[] = [];
    const onPath = new Set<string>();
    let at: string | null = start;
    while (at !== null && !done.has(at) && !onPath.has(at)) {
      path.push(at);
      onPath.add(at);
      at = mgr.get(at) ?? null;
    }
    if (at !== null && onPath.has(at)) {
      const cycle = path.slice(path.indexOf(at));
      const min = [...cycle].sort()[0]!;
      broken.push({ employeeId: min, managerId: mgr.get(min)!,
        reason: "cycle" });
      mgr.set(min, null);
    }
    for (const p of path) done.add(p);
  }
}

const byName = (a: OrgRow, b: OrgRow) =>
  a.fullName < b.fullName ? -1 : a.fullName > b.fullName ? 1
    : a.employeeId < b.employeeId ? -1 : a.employeeId > b.employeeId ? 1
      : 0;

/** Steps 4 and 5: depth-first, siblings by name then id. */
function layout(rows: OrgRow[], mgr: Map<string, string | null>,
  rootId?: string): { roots: string[]; nodes: OrgNode[] } {
  const kids = new Map<string | null, OrgRow[]>();
  for (const r of rows.filter((x) => mgr.has(x.employeeId))) {
    const m = mgr.get(r.employeeId)!;
    kids.set(m, [...(kids.get(m) ?? []), r]);
  }
  for (const list of kids.values()) list.sort(byName);
  const nodes: OrgNode[] = [];
  const visit = (r: OrgRow, depth: number) => {
    const children = kids.get(r.employeeId) ?? [];
    nodes.push({ employeeId: r.employeeId, fullName: r.fullName,
      fullNameAr: r.fullNameAr, jobTitle: r.jobTitle,
      departmentId: r.departmentId, departmentName: r.departmentName,
      managerId: mgr.get(r.employeeId)!, directReportCount: children.length,
      depth });
    for (const c of children) visit(c, depth + 1);
  };
  const start = rootId === undefined ? kids.get(null) ?? []
    : rows.filter((r) => r.employeeId === rootId && mgr.has(rootId));
  for (const r of start) visit(r, 0);
  return { roots: start.map((r) => r.employeeId), nodes };
}

/** The org chart: everyone active exactly once, cycles broken. */
export function buildOrgChart(rows: OrgRow[], rootId?: string): Tree {
  const brokenLinks: BrokenLink[] = [];
  const mgr = managersOf(rows, brokenLinks);
  breakCycles(mgr, brokenLinks);
  const { roots, nodes } = layout(rows, mgr, rootId);
  const ids = new Set(nodes.map((n) => n.employeeId));
  return { roots, nodes,
    brokenLinks: brokenLinks.filter((b) => ids.has(b.employeeId)) };
}

import { isoValid } from "./dates";
import {
  rowOn,
  type Batch,
  type ConnStore,
  type Connector,
  type OppField,
  type OppRow,
  type Plan,
  type Problem,
  type Skip,
  type Change,
  type MapRow,
} from "./connector";

/** "Sales system (Demo connector)": the label is part of the contract. */
/** The largest value a pipeline row may hold, in fils (a cap, not a
 * price). */
const MAX_FILS = 1_000_000_000_000;

export const SALES_LABEL = "Sales system (Demo connector)";

export const SALES_MAPPING: readonly MapRow[] = [
  { id: "name", from: "Deal name", to: "Opportunity name", on: true },
  { id: "value", from: "Deal value", to: "Opportunity value", on: true },
  { id: "stage", from: "Deal stage", to: "Pipeline stage", on: true },
  { id: "closeBy", from: "Expected close", to: "Close by", on: true },
  { id: "owner", from: "Sales owner", to: "Owner", on: true },
];

interface Revision { readonly from: string; readonly value?: number;
  readonly stage?: string }

interface Deal extends OppRow { readonly revisions?: readonly Revision[] }

/**
 * Fictional deals of a fictional company, in whole fils. The stages are
 * ids of the bank-products template (the CRM's default). A deal moves on
 * a date, so a later run has something to update. The last deal names a
 * stage the template does not have: a problem row for the log.
 */
const DEALS: readonly Deal[] = [
  { ext: "S-1001", name: "Meridian Foods cash-management bundle",
    value: 18500000, stage: "new", closeBy: "2027-01-31", owner: "hr",
    revisions: [{ from: "2026-11-17", stage: "contacted",
      value: 19250000 }] },
  { ext: "S-1002", name: "Harbour Freight payroll accounts",
    value: 42000000, stage: "contacted", closeBy: "2027-02-15",
    owner: "gm" },
  { ext: "S-1003", name: "Palm Court Clinics savings plan",
    value: 7600000, stage: "new", closeBy: "2027-01-20", owner: "manager",
    revisions: [{ from: "2026-11-10", value: 8100000 }] },
  { ext: "S-1004", name: "Desert Rose Catering trade finance",
    value: 25500000, stage: "contacted", closeBy: "2027-03-05",
    owner: "hr" },
  { ext: "S-1005", name: "Blue Dune Schools deposit scheme",
    value: 12300000, stage: "new", closeBy: "2027-02-01", owner: "gm",
    revisions: [{ from: "2026-11-24", stage: "contacted" }] },
  { ext: "S-1099", name: "Old Quarter Traders review",
    value: 5000000, stage: "pending-review", closeBy: "2027-01-10",
    owner: "manager" },
];

/** The deal as the sales system holds it on a day. */
function asOn(d: Deal, now: string): OppRow {
  const done = (d.revisions ?? []).filter((r) => r.from <= now)
    .sort((a, b) => a.from < b.from ? -1 : 1);
  let row: OppRow = { ext: d.ext, name: d.name, value: d.value,
    stage: d.stage, closeBy: d.closeBy, owner: d.owner };
  for (const r of done) {
    row = { ...row, value: r.value ?? row.value,
      stage: r.stage ?? row.stage };
  }
  return row;
}

function check(row: OppRow, s: ConnStore): Problem["code"] | null {
  if (row.ext.trim() === "") return "id-missing";
  if (rowOn(s, "name") && row.name.trim() === "") return "name-missing";
  if (rowOn(s, "value") && !(Number.isSafeInteger(row.value) &&
    row.value >= 0 && row.value <= MAX_FILS)) return "value-bad";
  if (rowOn(s, "closeBy") && !isoValid(row.closeBy)) return "date-bad";
  if (rowOn(s, "stage") && !s.stages.includes(row.stage)) {
    return "stage-unknown";
  }
  if (rowOn(s, "owner") && s.owners[row.owner] === undefined) {
    return "owner-unknown";
  }
  return null;
}

/** What the batch would do to the CRM: pure, and the same twice. */
function plan(batch: Batch, s: ConnStore): Plan {
  const create: Change[] = [];
  const update: Change[] = [];
  const skip: Skip[] = [];
  const problems: Problem[] = [];
  if (batch.kind !== "opps") return { create, update, skip, problems };
  const seen = new Set<string>();
  for (const row of batch.rows) {
    if (seen.has(row.ext)) {
      problems.push({ ext: row.ext, code: "duplicate" });
      continue;
    }
    seen.add(row.ext);
    const bad = check(row, s);
    if (bad !== null) {
      problems.push({ ext: row.ext, code: bad });
      continue;
    }
    const id = s.links[row.ext];
    if (id === undefined) {
      create.push({ kind: "opp-create", ext: row.ext, row });
      continue;
    }
    const have = s.opps.find((o) => o.id === id);
    if (have === undefined) {
      problems.push({ ext: row.ext, code: "gone" });
      continue;
    }
    const fields: OppField[] = [];
    if (rowOn(s, "name") && have.name !== row.name) fields.push("name");
    if (rowOn(s, "value") && have.value !== row.value) {
      fields.push("value");
    }
    if (rowOn(s, "stage") && have.stage !== row.stage) {
      fields.push("stage");
    }
    if (rowOn(s, "closeBy") && have.closeBy !== row.closeBy) {
      fields.push("closeBy");
    }
    if (fields.length === 0) skip.push({ ext: row.ext, why: "unchanged" });
    else update.push({ kind: "opp-update", ext: row.ext, oppId: id, row,
      fields });
  }
  return { create, update, skip, problems };
}

export const SALES: Connector = {
  id: "sales",
  label: SALES_LABEL,
  target: "pipe",
  mapping: SALES_MAPPING,
  fetch: (now) => ({ kind: "opps", rows: DEALS.map((d) => asOn(d, now)) }),
  plan,
};

import { BI_FEED_LIMIT_DEFAULT, BI_PAY_SCOPE, BI_SCOPE,
  type BiColumn, type BiDataset, type BiFeedQuery, type BiRefusal }
  from "@payroll/contract";
import { ApiError } from "../http/errors";
import type { FeedPrincipal } from "./port";

const PAY_ROLES = ["owner", "hr"];

export interface FeedPlan {
  dataset: BiDataset;
  /** Indexes into the dataset's columns, in output order. */
  keep: number[];
  columns: BiColumn[];
  masked: string[];
  limit: number;
  offset: number;
}

const refuse = (code: "FORBIDDEN" | "SCOPE_MISSING" | "NOT_FOUND",
  reason: BiRefusal) => new ApiError(code, undefined, { reason });

/** May this token read person-pay columns? Both conditions, always. */
export function mayReadPay(p: FeedPrincipal): boolean {
  return p.scopes.includes(BI_PAY_SCOPE) &&
    p.creatorRole !== null && PAY_ROLES.includes(p.creatorRole);
}

/** Who may read what, once. Throws an ApiError for every refusal. */
export function planFeed(sets: readonly BiDataset[], p: FeedPrincipal,
  id: string, q: BiFeedQuery): FeedPlan {
  if (p.creatorRole === "it") throw refuse("FORBIDDEN", "it-seat-refused");
  if (!p.scopes.includes(BI_SCOPE)) throw new ApiError("SCOPE_MISSING",
    undefined, { scope: BI_SCOPE });
  const dataset = sets.find((d) => d.id === id);
  if (dataset === undefined) throw refuse("NOT_FOUND", "unknown-dataset");
  if (!p.allowed.includes(id)) {
    throw refuse("SCOPE_MISSING", "dataset-not-allowed");
  }
  const pay = mayReadPay(p);
  const cols = dataset.columns;
  const wanted = q.columns === undefined ? null : q.columns.split(",");
  if (wanted !== null) {
    for (const w of wanted) {
      const c = cols.find((x) => x.id === w);
      if (c === undefined) throw new ApiError("VALIDATION_FAILED",
        undefined, { fields: [`query.columns.${w}`] });
      if (c.pay && !pay) throw refuse("SCOPE_MISSING",
        p.scopes.includes(BI_PAY_SCOPE) ? "creator-role-refused"
          : "pay-scope-required");
    }
  }
  const keep = cols.flatMap((c, i) => (c.pay && !pay) ||
    (wanted !== null && !wanted.includes(c.id)) ? [] : [i]);
  const masked = cols.filter((c) => c.pay && !pay).map((c) => c.id);
  return { dataset, keep, columns: keep.map((i) => cols[i]!), masked,
    limit: q.limit ?? BI_FEED_LIMIT_DEFAULT,
    offset: q.cursor === undefined ? 0 : Number(q.cursor) };
}

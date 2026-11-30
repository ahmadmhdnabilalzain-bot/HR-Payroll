import { EngineError } from "@payroll/engine";

/**
 * Routings: the operations that turn components into a made part.
 * Money is whole fils, time is whole minutes, so a rate is applied
 * once per operation and rounded once, never accumulated as a float.
 */
export interface RoutingOp {
  seq: number;
  wcId: string;
  name: string;
  setupMin: number;
  runMinPerUnit: number;
  /** "" for in-house; else the subcontractor's name. */
  supplier: string;
  /** Fils per unit, charged only when `supplier` is not empty. */
  feePerUnit: number;
}

export interface Rates {
  labourPerHour: number;
  overheadPerHour: number;
}

/** A whole, non-negative, safe number or an EngineError. */
export function whole(n: number, what: string): number {
  if (!Number.isSafeInteger(n) || n < 0) {
    throw new EngineError("NOT_WHOLE", `${what} must be a whole number`,
      { what, value: String(n) });
  }
  return n;
}

/**
 * a * b / c rounded half away from zero, exact (BigInt inside, so a
 * large product cannot lose a fil to float error).
 */
export function mulDiv(a: number, b: number, c: number): number {
  if (!Number.isSafeInteger(a) || !Number.isSafeInteger(b) ||
    !Number.isSafeInteger(c) || c <= 0) {
    throw new EngineError("NOT_WHOLE", "mulDiv needs whole numbers",
      { a: String(a), b: String(b), c: String(c) });
  }
  const num = BigInt(a) * BigInt(b);
  const neg = num < 0n;
  const abs = neg ? -num : num;
  const den = BigInt(c);
  const q = (2n * abs + den) / (2n * den);
  const out = Number(q);
  if (!Number.isSafeInteger(out)) {
    throw new EngineError("TOO_BIG", "result is too large");
  }
  return neg ? -out : out;
}

/** Minutes one operation takes for `qty` units. */
export function opMinutes(op: RoutingOp, qty: number): number {
  whole(qty, "qty");
  whole(op.setupMin, "setupMin");
  whole(op.runMinPerUnit, "runMinPerUnit");
  return op.setupMin + op.runMinPerUnit * qty;
}

export interface RoutingCost {
  labour: number;
  overhead: number;
  subcontract: number;
  /** In-house minutes only: a subcontracted step uses no work centre. */
  minutes: number;
}

/** What a run of `qty` units costs through the routing, in fils. */
export function routingCost(ops: readonly RoutingOp[], qty: number,
  rates: (wcId: string) => Rates): RoutingCost {
  const t: RoutingCost = { labour: 0, overhead: 0, subcontract: 0,
    minutes: 0 };
  for (const op of ops) {
    const m = opMinutes(op, qty);
    if (op.supplier !== "") {
      t.subcontract += whole(op.feePerUnit, "feePerUnit") * qty;
      continue;
    }
    const r = rates(op.wcId);
    t.labour += mulDiv(m, whole(r.labourPerHour, "labourPerHour"), 60);
    t.overhead += mulDiv(m, whole(r.overheadPerHour, "overheadPerHour"),
      60);
    t.minutes += m;
  }
  return t;
}

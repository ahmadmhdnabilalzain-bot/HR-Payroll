import { maskAmountsText, MONEY_MASK, redactIdentifiers }
  from "@payroll/ai";
import { formatAed } from "@payroll/engine";
import type { Fils } from "@payroll/engine";
import { DIRECTORY_FIELDS, TOOL_POLICY, type SeatContext, type ToolName }
  from "./contract";
import type { PersonRecord } from "./backend";

/** The one place the seat rules are applied. */

export const IT_NO_PAY = "The IT manager sees no pay.";
export const NOT_ALLOWED = "This seat may not use that tool.";

export const mayCall = (ctx: SeatContext, tool: ToolName): boolean =>
  TOOL_POLICY[tool].seats.includes(ctx.seat);

/**
 * Mirror of apps/web/src/demo/time-off.ts `visibleIds`: hr, gm and it
 * see everyone; an employee sees only themself; a manager sees
 * themself and the people whose approver they are.
 */
export function visiblePeople(ctx: SeatContext,
  all: readonly PersonRecord[]): PersonRecord[] {
  if (ctx.seat === "hr" || ctx.seat === "gm" || ctx.seat === "it") {
    return [...all];
  }
  if (ctx.seat === "employee") return all.filter((p) => p.id === ctx.personId);
  return all.filter((p) => p.id === ctx.personId ||
    p.approverId === ctx.personId);
}

/** A directory row cut to the fields the seat may read. */
export function project(p: PersonRecord, ctx: SeatContext)
  : Record<string, string> {
  const all: Record<string, string> = { id: p.id, name: p.name.en,
    department: p.department, job: p.job, email: p.email,
    number: p.number, location: p.location, nationality: p.nationality,
    joiningDate: p.joiningDate };
  const out: Record<string, string> = {};
  for (const f of DIRECTORY_FIELDS[ctx.seat]) {
    const v = all[f];
    if (v !== undefined) out[f] = v;
  }
  return out;
}

/** The seat sees no pay at all (the IT manager). */
export const noPay = (ctx: SeatContext): boolean => ctx.seat === "it";

export interface Money { fils?: string; text: string }

/** Money as { fils, text }; masked, the fils are left out. */
export function money(f: bigint, ctx: SeatContext): Money {
  if (ctx.hideAmounts) return { text: MONEY_MASK };
  return { fils: f.toString(), text: formatAed(f as Fils) };
}

const KEEP = new Set(["fils", "id", "subjectId", "employeeId", "date",
  "joiningDate", "month", "requestedOn", "route", "number", "email",
  "year", "asOf", "line"]);

/**
 * The output safety net: every string goes through the identifier
 * redaction and, when Hide amounts is on, the amount mask. Keys that
 * hold ids, dates and the directory's own fields are left as they are.
 */
export function sanitise<T>(value: T, ctx: SeatContext): T {
  const walk = (v: unknown, key: string): unknown => {
    if (typeof v === "string") return KEEP.has(key) ? v : text(v, ctx);
    if (Array.isArray(v)) return v.map((x) => walk(x, key));
    if (typeof v === "object" && v !== null) {
      return Object.fromEntries(Object.entries(v)
        .map(([k, x]) => [k, walk(x, k)]));
    }
    return v;
  };
  return walk(value, "") as T;
}

export function text(s: string, ctx: SeatContext): string {
  const clean = redactIdentifiers(s).text;
  return ctx.hideAmounts ? maskAmountsText(clean) : clean;
}

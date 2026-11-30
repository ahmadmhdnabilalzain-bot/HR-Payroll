import type { Seat } from "@payroll/ai";

/**
 * The read-only MCP tool set and the rules every tool obeys (LEDGER
 * 24dp). This file is the SPEC the server (server.ts, tools/*) and the
 * tests (tests/seats.test.ts, tests/masking.test.ts) are both written
 * against. There are NO write tools: a tool that changes a record, sends
 * a message or signs anything is refused at build time (a test lists the
 * tool names and their `readOnly: true`).
 *
 * Seat rules (mirror apps/web/src/demo/time-off.ts `visibleIds` and
 * the Assistant rule table, apps/web/src/assist/rules-*.ts):
 * - employee: own records only.
 * - manager: own records and those of people whose approver they are.
 * - hr, gm: every person (directory fields and, for hr and gm, a few
 *   more); own payslip only (never another person's salary through
 *   this server).
 * - it: the directory (to set up access) and own leave; NEVER any pay:
 *   no payslip, no amount in any text, no salary field.
 * - Hide amounts: every amount is replaced by MONEY_MASK, in every
 *   field and in free text, for every seat.
 * - Never returned to any seat: Emirates ID, IBAN, passport number,
 *   salary components, labour card number.
 */
export const TOOL_NAMES = ["search_people", "explain_payslip",
  "leave_balance", "open_approvals", "find_report"] as const;
export type ToolName = (typeof TOOL_NAMES)[number];

/** Who the server speaks for: set once at start, never by the client. */
export interface SeatContext {
  seat: Seat;
  /** The employee id the seat stands for (own records). */
  personId: string;
  /** Hide amounts is on for this seat. */
  hideAmounts: boolean;
}

export interface ToolPolicy {
  /** Seats that may call the tool; others get a refusal, never data. */
  seats: readonly Seat[];
  /** The answer can hold pay: never for `it`, masked by Hide amounts. */
  pay: boolean;
  /** One plain sentence: what the tool reads. */
  reads: string;
}

const ALL: readonly Seat[] = ["employee", "manager", "hr", "gm", "it"];

export const TOOL_POLICY: Record<ToolName, ToolPolicy> = {
  search_people: { seats: ALL, pay: false,
    reads: "The people directory, limited to the people the seat may see " +
      "and to the fields the seat may read." },
  explain_payslip: { seats: ["employee", "manager", "hr", "gm"], pay: true,
    reads: "The seat's own latest payslip, line by line, with the rule " +
      "behind each line." },
  leave_balance: { seats: ALL, pay: false,
    reads: "The seat's own annual leave balance and booked days." },
  open_approvals: { seats: ["manager", "hr", "gm"], pay: false,
    reads: "Requests waiting for this seat's decision (leave, claims)." },
  find_report: { seats: ["hr", "gm"], pay: false,
    reads: "The report catalogue, limited to reports the seat may open." },
};

/** Directory fields by seat (search_people). `name` and `department`
 * and `job` are in every list. */
export const DIRECTORY_FIELDS: Record<Seat, readonly string[]> = {
  employee: ["id", "name", "department", "job"],
  manager: ["id", "name", "department", "job", "email"],
  hr: ["id", "name", "department", "job", "email", "number", "location",
    "nationality", "joiningDate"],
  gm: ["id", "name", "department", "job", "email", "number", "location",
    "nationality", "joiningDate"],
  it: ["id", "name", "department", "job", "email"],
};

/** Never in any tool output, for any seat (a test scans every output). */
export const NEVER_RETURNED: readonly string[] = ["emiratesId", "iban",
  "passport", "basicMonthly", "allowances", "labourPersonId"];

/** A tool's reply: structured data plus the audit facts. */
export interface ToolResult {
  /** True when the seat may not call it or may not see the record. */
  refused: boolean;
  /** Plain words, English (the seat's client renders them). */
  message: string;
  /** JSON-safe data; money as { fils: string, text: string }. */
  data: unknown;
  /** Amounts were masked (Hide amounts) or removed (IT). */
  masked: boolean;
}

/** One audit line per call: ids and flags, never arguments or data. */
export interface McpAuditRecord {
  on: string;
  seat: Seat;
  tool: string;
  outcome: "ok" | "refused" | "error";
  masked: boolean;
}

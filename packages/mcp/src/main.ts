#!/usr/bin/env -S npx tsx
import { appendFileSync } from "node:fs";
import { SEATS, type Seat } from "@payroll/ai";
import { AS_OF } from "@payroll/demo-data";
import type { McpAuditRecord } from "./contract";
import { createDemoBackend, demoSeat } from "./demo-backend";
import { createMcpServer } from "./server";
import { runStdio } from "./stdio";

/**
 * mubinflow-mcp [--seat employee|manager|hr|gm|it] [--hide-amounts]
 * Env: MUBINFLOW_MCP_SEAT (the seat, when --seat is not given) and
 * MUBINFLOW_MCP_AUDIT_FILE (audit lines appended there as JSON; else
 * they go to stderr). stdout carries only the protocol.
 */
function seatOf(argv: string[]): Seat | string {
  const i = argv.indexOf("--seat");
  if (i >= 0) return argv[i + 1] ?? "";
  const fromEnv = process.env["MUBINFLOW_MCP_SEAT"];
  return fromEnv !== undefined && fromEnv !== "" ? fromEnv : "employee";
}

function main(): void {
  const argv = process.argv.slice(2);
  const seat = seatOf(argv);
  if (!(SEATS as readonly string[]).includes(seat)) {
    process.stderr.write(`mubinflow-mcp: unknown seat "${seat}". ` +
      `Use one of: ${SEATS.join(", ")}.\n`);
    process.exit(2);
  }
  const file = process.env["MUBINFLOW_MCP_AUDIT_FILE"];
  const audit = (r: McpAuditRecord): void => {
    const line = `${JSON.stringify(r)}\n`;
    if (file !== undefined && file !== "") appendFileSync(file, line);
    else process.stderr.write(line);
  };
  const ctx = demoSeat(seat as Seat, argv.includes("--hide-amounts"));
  const server = createMcpServer({ backend: createDemoBackend(), ctx,
    on: AS_OF, audit });
  void runStdio(server, process.stdin, process.stdout);
}

main();

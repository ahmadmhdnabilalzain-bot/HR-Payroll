import { TOOL_NAMES, TOOL_POLICY, type McpAuditRecord, type SeatContext,
  type ToolName, type ToolResult } from "./contract";
import type { McpBackend } from "./backend";
import { INTERNAL_ERROR, INVALID_PARAMS, INVALID_REQUEST,
  METHOD_NOT_FOUND, asRequest, isRecord, rpcError, rpcResult,
  type JsonRpcResponse } from "./jsonrpc";
import { IT_NO_PAY, NOT_ALLOWED, mayCall, sanitise, text } from "./policy";
import { explainPayslip } from "./tools/explain_payslip";
import { findReport } from "./tools/find_report";
import { leaveBalance } from "./tools/leave_balance";
import { openApprovals } from "./tools/open_approvals";
import { searchPeople } from "./tools/search_people";
import { ArgError, type ToolDef, type ToolDescriptor }
  from "./tools/types";

export type { ToolDescriptor } from "./tools/types";

export interface McpServerOptions {
  backend: McpBackend;
  ctx: SeatContext;
  /** The date for audit lines (the demo's AS_OF; never the clock). */
  on: string;
  audit?(r: McpAuditRecord): void;
}

export interface McpServer {
  handle(msg: unknown): Promise<JsonRpcResponse | null>;
  callTool(name: string, args: unknown): Promise<ToolResult>;
  tools(): ToolDescriptor[];
}

const DEFS: Record<ToolName, ToolDef> = { search_people: searchPeople,
  explain_payslip: explainPayslip, leave_balance: leaveBalance,
  open_approvals: openApprovals, find_report: findReport };

const VERSIONS = ["2024-11-05", "2025-03-26", "2025-06-18"];
const INSTRUCTIONS = "MubinFlow read-only demo server over fictional " +
  "data (Zarqan Demo Bank). It reads records for the seat it was started " +
  "for and changes nothing.";

const isTool = (n: string): n is ToolName =>
  (TOOL_NAMES as readonly string[]).includes(n);

export function createMcpServer(opts: McpServerOptions): McpServer {
  const { ctx, backend, on } = opts;

  const audit = (tool: string, outcome: McpAuditRecord["outcome"],
    masked: boolean): void => {
    try {
      opts.audit?.({ on, seat: ctx.seat, tool, outcome, masked });
    } catch { /* an audit sink must never break a call */ }
  };

  const tools = (): ToolDescriptor[] => TOOL_NAMES
    .filter((n) => mayCall(ctx, n)).map((n) => DEFS[n].descriptor);

  async function callTool(name: string, args: unknown)
    : Promise<ToolResult> {
    if (!isTool(name) || !mayCall(ctx, name)) {
      audit(name, "refused", false);
      const noPay = name === "explain_payslip" && ctx.seat === "it";
      return { refused: true, data: null,
        message: noPay ? `${NOT_ALLOWED} ${IT_NO_PAY}` : NOT_ALLOWED,
        masked: false };
    }
    try {
      const a = args === undefined || args === null ? {} : args;
      if (!isRecord(a)) throw new ArgError("Arguments must be an object.");
      const raw = DEFS[name].run(a, { ctx, backend, on });
      const r: ToolResult = { refused: raw.refused,
        message: text(raw.message, ctx), data: sanitise(raw.data, ctx),
        masked: raw.masked || (ctx.hideAmounts && TOOL_POLICY[name].pay &&
          !raw.refused) };
      audit(name, r.refused ? "refused" : "ok", r.masked);
      return r;
    } catch (e) {
      audit(name, "error", false);
      const message = e instanceof ArgError ? e.message
        : "The tool could not read that record.";
      const r: ToolResult = { refused: false, message, data: null,
        masked: false };
      errors.add(r);
      return r;
    }
  }

  /** Results that came from a failed call (bad arguments, a fault). */
  const errors = new WeakSet<ToolResult>();

  const toolReply = (r: ToolResult) => {
    const data = r.data ?? { message: r.message };
    return { content: [{ type: "text", text: JSON.stringify(data) }],
      structuredContent: data, isError: r.refused || errors.has(r) };
  };

  async function dispatch(msg: unknown): Promise<JsonRpcResponse | null> {
    const req = asRequest(msg);
    if (req === null) return rpcError(null, INVALID_REQUEST,
      "Invalid request.");
    const id = req.id;
    const reply = (r: unknown): JsonRpcResponse | null =>
      id === undefined ? null : rpcResult(id, r);
    const fail = (code: number, m: string): JsonRpcResponse | null =>
      id === undefined ? null : rpcError(id, code, m);
    const p = isRecord(req.params) ? req.params : {};
    switch (req.method) {
      case "initialize": {
        const v = p["protocolVersion"];
        const version = typeof v === "string" && VERSIONS.includes(v)
          ? v : "2025-03-26";
        return reply({ protocolVersion: version,
          capabilities: { tools: {} },
          serverInfo: { name: "mubinflow-mcp", version: "0.0.0" },
          instructions: INSTRUCTIONS });
      }
      case "notifications/initialized": return null;
      case "ping": return reply({});
      case "tools/list": return reply({ tools: tools() });
      case "tools/call": {
        const name = p["name"];
        if (typeof name !== "string" || !isTool(name)) {
          return fail(INVALID_PARAMS, "Unknown tool or missing name.");
        }
        const a = p["arguments"];
        if (a !== undefined && !isRecord(a)) {
          return fail(INVALID_PARAMS, "Arguments must be an object.");
        }
        const r = await callTool(name, a);
        return reply(toolReply(r));
      }
      default:
        return fail(METHOD_NOT_FOUND, `Method not found: ${req.method}`);
    }
  }

  return {
    tools, callTool,
    async handle(msg) {
      try {
        return await dispatch(msg);
      } catch {
        const id = isRecord(msg) && (typeof msg["id"] === "string" ||
          typeof msg["id"] === "number") ? msg["id"] : null;
        return rpcError(id, INTERNAL_ERROR, "Internal error.");
      }
    },
  };
}

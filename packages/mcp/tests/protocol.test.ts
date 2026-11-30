import { describe, expect, it } from "vitest";
import { TOOL_NAMES, type McpAuditRecord } from "../src/contract";
import { createDemoBackend, createMcpServer, demoSeat } from "../src/index";

const NEEDLE = "zzneedle-query-4711";

function make(seat: "hr" | "employee" = "hr") {
  const audit: McpAuditRecord[] = [];
  const server = createMcpServer({ backend: createDemoBackend(),
    ctx: demoSeat(seat), on: "2026-10-15",
    audit: (r: McpAuditRecord) => { audit.push(r); } });
  return { server, audit };
}
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const rpc = (id: number, method: string, params?: unknown) =>
  ({ jsonrpc: "2.0", id, method, ...(params === undefined ? {} : { params }) });

describe("mcp protocol", () => {
  it("initialize echoes a supported version and lists tools", async () => {
    const { server } = make();
    const r: Any = await server.handle(rpc(1, "initialize", {
      protocolVersion: "2024-11-05", capabilities: {},
      clientInfo: { name: "t", version: "0" } }));
    expect(r.id).toBe(1);
    expect(r.result.protocolVersion).toBe("2024-11-05");
    expect(r.result.capabilities.tools).toBeDefined();
  });

  it("initialize falls back for an unsupported version", async () => {
    const { server } = make();
    const r: Any = await server.handle(rpc(2, "initialize", {
      protocolVersion: "1999-01-01", capabilities: {},
      clientInfo: { name: "t", version: "0" } }));
    expect(r.result.protocolVersion).not.toBe("1999-01-01");
    expect(r.result.protocolVersion).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it("notifications/initialized returns null", async () => {
    const { server } = make();
    expect(await server.handle({ jsonrpc: "2.0",
      method: "notifications/initialized" })).toBeNull();
  });

  it("ping answers an empty result", async () => {
    const { server } = make();
    const r: Any = await server.handle(rpc(3, "ping"));
    expect(r.id).toBe(3);
    expect(r.result).toEqual({});
  });

  it("tools/list is read-only throughout", async () => {
    const { server } = make();
    const r: Any = await server.handle(rpc(4, "tools/list"));
    const tools: Any[] = r.result.tools;
    expect(tools.map((t) => t.name).sort())
      .toEqual([...TOOL_NAMES].sort());
    for (const t of tools) {
      expect(t.annotations?.readOnlyHint, t.name).toBe(true);
      expect(t.name).not.toMatch(
        /^(create|update|delete|set|send|approve|sign|write)/);
    }
  });

  it("unknown method is -32601", async () => {
    const { server } = make();
    const r: Any = await server.handle(rpc(5, "resources/frobnicate"));
    expect(r.error.code).toBe(-32601);
  });

  it("malformed params are -32602", async () => {
    const { server } = make();
    for (const params of [undefined, "text", 5, {}, { name: 7 },
      { name: "search_people", arguments: "no" }]) {
      const r: Any = await server.handle(rpc(6, "tools/call", params));
      expect(r.error?.code, JSON.stringify(params)).toBe(-32602);
    }
  });

  it("an unknown tool is an error result, not a throw", async () => {
    const { server } = make();
    const r: Any = await server.handle(rpc(7, "tools/call",
      { name: "delete_everything", arguments: {} }));
    expect(r.error ?? r.result.isError).toBeTruthy();
    if (r.result) expect(r.result.isError).toBe(true);
    const c = await server.callTool("delete_everything", {});
    expect(c.refused).toBe(true);
    expect(c.data).toBeNull();
  });

  it("audits exactly one record per tools/call, with no content", async () => {
    const { server, audit } = make();
    await server.handle(rpc(8, "initialize", { protocolVersion:
      "2024-11-05", capabilities: {}, clientInfo: { name: "t",
        version: "0" } }));
    await server.handle(rpc(9, "tools/list"));
    expect(audit).toHaveLength(0);
    const r: Any = await server.handle(rpc(10, "tools/call",
      { name: "search_people", arguments: { query: NEEDLE } }));
    expect(r.result).toBeDefined();
    expect(audit).toHaveLength(1);
    expect(audit[0]!.tool).toBe("search_people");
    expect(audit[0]!.seat).toBe("hr");
    expect(["ok", "refused", "error"]).toContain(audit[0]!.outcome);
    expect(JSON.stringify(audit)).not.toContain(NEEDLE);
    // A name that is no tool is a -32602 before any tool: not audited.
    await server.handle(rpc(11, "tools/call",
      { name: "nope", arguments: { query: NEEDLE } }));
    expect(audit).toHaveLength(1);
    // Straight through callTool it is a refusal and is audited.
    await server.callTool("nope", { query: NEEDLE });
    expect(audit).toHaveLength(2);
    expect(audit[1]!.outcome).toBe("refused");
    expect(JSON.stringify(audit)).not.toContain(NEEDLE);
    const keys = Object.keys(audit[0]!).sort();
    expect(keys).toEqual(["masked", "on", "outcome", "seat", "tool"]);
  });

  it("a refused call is audited as refused", async () => {
    const { server, audit } = make("employee");
    await server.handle(rpc(12, "tools/call",
      { name: "find_report", arguments: { query: NEEDLE } }));
    expect(audit).toHaveLength(1);
    expect(audit[0]!.outcome).toBe("refused");
  });
});

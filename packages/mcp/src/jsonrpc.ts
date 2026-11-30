/**
 * JSON-RPC 2.0 types and parsing for the MCP server (newline-delimited
 * JSON over stdio). Hand written: no SDK, no dependency.
 */
export type JsonRpcId = string | number | null;

export interface JsonRpcRequest {
  jsonrpc: "2.0";
  /** Absent on a notification (no reply is ever sent). */
  id?: JsonRpcId;
  method: string;
  params?: unknown;
}

export interface JsonRpcError { code: number; message: string;
  data?: unknown }

export type JsonRpcResponse =
  | { jsonrpc: "2.0"; id: JsonRpcId; result: unknown }
  | { jsonrpc: "2.0"; id: JsonRpcId; error: JsonRpcError };

export const PARSE_ERROR = -32700;
export const INVALID_REQUEST = -32600;
export const METHOD_NOT_FOUND = -32601;
export const INVALID_PARAMS = -32602;
export const INTERNAL_ERROR = -32603;

export const rpcResult = (id: JsonRpcId, result: unknown)
  : JsonRpcResponse => ({ jsonrpc: "2.0", id, result });

export const rpcError = (id: JsonRpcId, code: number, message: string)
  : JsonRpcResponse => ({ jsonrpc: "2.0", id, error: { code, message } });

export const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

/** A request object, or null when the message is not one. */
export function asRequest(msg: unknown): JsonRpcRequest | null {
  if (!isRecord(msg) || msg["jsonrpc"] !== "2.0") return null;
  if (typeof msg["method"] !== "string") return null;
  const id = msg["id"];
  if (id !== undefined && id !== null && typeof id !== "string" &&
    typeof id !== "number") return null;
  const out: JsonRpcRequest = { jsonrpc: "2.0", method: msg["method"] };
  if (id !== undefined) out.id = id;
  if (msg["params"] !== undefined) out.params = msg["params"];
  return out;
}

/** One input line: the parsed message, or the error reply to send. */
export function parseLine(line: string):
  { ok: true; msg: unknown } | { ok: false; reply: JsonRpcResponse } {
  try {
    return { ok: true, msg: JSON.parse(line) as unknown };
  } catch {
    return { ok: false, reply: rpcError(null, PARSE_ERROR,
      "Parse error: the line is not valid JSON.") };
  }
}

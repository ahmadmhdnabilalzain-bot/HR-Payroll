import type { SeatContext, ToolName, ToolResult } from "../contract";
import type { McpBackend } from "../backend";

export interface ToolEnv { ctx: SeatContext; backend: McpBackend;
  on: string }

export interface ToolDescriptor {
  name: ToolName;
  description: string;
  inputSchema: Record<string, unknown>;
  annotations: { readOnlyHint: true; destructiveHint: false;
    idempotentHint: true; openWorldHint: false };
}

/** Bad arguments: the message says which one, never echoes values. */
export class ArgError extends Error {}

export interface ToolDef {
  descriptor: ToolDescriptor;
  run(args: Record<string, unknown>, env: ToolEnv): ToolResult;
}

export const ANNOTATIONS = { readOnlyHint: true, destructiveHint: false,
  idempotentHint: true, openWorldHint: false } as const;

export const done = (message: string, data: unknown, masked = false)
  : ToolResult => ({ refused: false, message, data, masked });

export const refuse = (message: string): ToolResult => ({ refused: true,
  message, data: null, masked: false });

/** An optional string argument, trimmed, at most `max` characters. */
export function optString(a: Record<string, unknown>, k: string,
  max: number): string | undefined {
  const v = a[k];
  if (v === undefined) return undefined;
  if (typeof v !== "string") throw new ArgError(`"${k}" must be a string.`);
  if (v.length > max) throw new ArgError(`"${k}" is too long.`);
  return v.trim();
}

export function reqString(a: Record<string, unknown>, k: string,
  max: number): string {
  const v = optString(a, k, max);
  if (v === undefined || v === "") {
    throw new ArgError(`"${k}" is required.`);
  }
  return v;
}

export function noExtras(a: Record<string, unknown>,
  allowed: readonly string[]): void {
  for (const k of Object.keys(a)) {
    if (!allowed.includes(k)) throw new ArgError(`Unknown argument "${k}".`);
  }
}

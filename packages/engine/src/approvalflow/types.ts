import { EngineError } from "../errors";

/** Shared shapes of the approval flow engine. Pure data, no clock. */
export type Lang = "en" | "ar";

/** A stable code plus string parameters; wording is in messages.ts. */
export interface Problem {
  code: string;
  params: Record<string, string>;
}

export type FieldValue = string | number | boolean | null;

/**
 * The document being signed off, as plain facts. Money fields are whole
 * fils (integers); the engine never reads a float as money.
 */
export interface DocumentFacts {
  doc: Record<string, FieldValue>;
  lines: Array<Record<string, FieldValue>>;
  /** By custom field id. */
  custom: Record<string, FieldValue>;
}

export const problem = (
  code: string,
  params: Record<string, string> = {},
): Problem => ({ code, params });

/** A problem raised as an engine error: code stays, params are detail. */
export const flowError = (p: Problem): EngineError =>
  new EngineError(p.code, p.code, p.params);

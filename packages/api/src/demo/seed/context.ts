import type { DemoCompany } from "@payroll/demo-data";
import type { AppDeps } from "../../deps";
import type { DemoClient } from "./client";
import type { SeedClock } from "./deps";

/** The demo logins. "approver" is the second owner (maker-checker). */
export type LoginName = "owner" | "approver" | "hr" | "manager" |
  "employee" | "viewer";

export const LOGIN_NAMES: readonly LoginName[] = ["owner", "approver",
  "hr", "manager", "employee", "viewer"];

/** DEMO ONLY: one fixed, public password for every demo login. */
export const DEMO_PASSWORD = "demo-only-password-2026";

export const loginEmail = (n: LoginName): string =>
  `${n}@demo-company.test`;

export interface DemoLogin {
  name: LoginName;
  email: string;
  role: "owner" | "hr" | "manager" | "employee";
  userId: string;
  /** The demo employee this login is, if any. */
  employeeId: string | null;
  /** Base32 TOTP secret (DEMO ONLY, published), or null without MFA. */
  totpSecret: string | null;
}

export interface SeedCtx {
  api: DemoClient;
  clock: SeedClock;
  deps: AppDeps;
  demo: DemoCompany;
  company: string;
  /** Live session tokens; all are logged out at the end. */
  tokens: Partial<Record<LoginName, string>>;
  logins: Partial<Record<LoginName, DemoLogin>>;
  /** demo-data id to API id. */
  ids: Map<string, string>;
  /** What the run did, by step; and what it left out, with why. */
  counts: Record<string, number>;
  skipped: string[];
}

export function tokenOf(ctx: SeedCtx, n: LoginName): string {
  const t = ctx.tokens[n];
  if (t === undefined) throw new Error(`demo seed: no ${n} session yet`);
  return t;
}

export function idOf(ctx: SeedCtx, demoId: string): string {
  const id = ctx.ids.get(demoId);
  if (id === undefined) throw new Error(`demo seed: no API id for ${demoId}`);
  return id;
}

export function count(ctx: SeedCtx, key: string, n = 1): void {
  ctx.counts[key] = (ctx.counts[key] ?? 0) + n;
}

/** One module's part of the seed; later modules add a step each. */
export interface SeedStep {
  name: string;
  /** Seed clock (UTC) the step starts at; steps run in this order. */
  at: string;
  run(ctx: SeedCtx): Promise<void>;
}

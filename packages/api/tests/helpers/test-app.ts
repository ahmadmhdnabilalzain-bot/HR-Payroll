import { randomBytes } from "node:crypto";
import type { App as Hono } from "../../src/http/context";
import { createApp } from "../../src/app";
import { base32Decode, totpCode } from "../../src/auth/totp";
import { keyringFromKey } from "../../src/crypto/keyring";
import type { SubjectHandler } from "../../src/approvals/subjects";
import type { Db } from "../../src/db/db";
import { financeGrantHolders } from "../../src/ledger/grant-holders";
import type { AppDeps } from "../../src/deps";
import type { RequestLimits } from "../../src/http/request-limits";
import {
  notConfiguredAccess,
  type AccessPort,
} from "../../src/ports/access";
import {
  notConnectedCalendar,
  type CalendarPort,
} from "../../src/ports/calendar";
import {
  notConfiguredDocuments,
  type DocumentPort,
} from "../../src/ports/documents";
import type { ReceiptReader } from "../../src/receipts/reader";
import { nullReceiptReader } from "../../src/receipts/reader";
import type { PdfRenderer } from "../../src/pdf/renderer";
import { textPdfRenderer } from "./text-pdf";
import { memoryBlobStore, type BlobStore } from "../../src/storage/blob";
import {
  PRODUCTION_AUTH_LIMITS,
  type AuthLimits,
} from "../../src/http/auth-throttle";
import { createTestDb } from "./test-db";
import type { MonitorStores } from "../../src/monitor/store";
import type { UptimeLog } from "../../src/monitor/uptime-log";
import { fakeChannels, type FakeChannels } from "./fake-channels";
import { RecordingSmsConnector } from "./sms-outbox";

export const TEST_KEK = new Uint8Array(32).fill(7);
export const PASSWORD = "correct horse battery staple";

export interface Clock {
  now: Date;
  advance(ms: number): void;
}

export function sequentialId(n: number): string {
  return `00000000-0000-4000-8000-${n.toString(16).padStart(12, "0")}`;
}

/**
 * The production policy, but with address limits no suite reaches (the
 * test clock never advances unless a test says so).
 */
export const TEST_AUTH_LIMITS: AuthLimits = { ...PRODUCTION_AUTH_LIMITS,
  perIpPerMinute: 1_000_000, perIpFailures: 1_000_000,
  signupPerIpPerHour: 1_000_000 };

/** The production classes, with limits no suite reaches. */
export const TEST_REQUEST_LIMITS: RequestLimits = {
  read: { name: "req-read", perUser: 1e9, perCompany: 1e9 },
  write: { name: "req-write", perUser: 1e9, perCompany: 1e9 },
  heavy: { name: "req-heavy", perUser: 1e9, perCompany: 1e9 },
};

export interface AppOpts {
  /** Per-user and per-company request limits (default: unreachable). */
  requestLimits?: Partial<RequestLimits>;
  /** Sign-in throttling (default: no address limits). */
  authLimits?: Partial<AuthLimits>;
  /** Trusted proxies: read X-Forwarded-For (default 0: ignored). */
  trustProxyHops?: number;
  /** `POST /v1/signup` creates companies (default: yes, as in dev). */
  signupEnabled?: boolean;
  start?: string;
  db?: Db;
  calendar?: CalendarPort;
  documents?: DocumentPort;
  access?: AccessPort;
  /** Approval subject handlers (default: the app's own). */
  subjects?: SubjectHandler[];
  /** Receipt reader (default: the null reader). */
  reader?: ReceiptReader;
  /** Channel fakes (default: every provider configured). */
  channels?: FakeChannels;
  /** Letter renderer (default: the readable text renderer). */
  pdf?: PdfRenderer;
  /** Blob store (default: a fresh memory store). */
  blobs?: BlobStore;
  /**
   * How new a code check must be for a `recentMfa` route, in minutes.
   * Tests default to ten years, because many advance the clock for hours
   * or days between sign-in and an owner action and are not about this
   * rule; the tests that are pass the production number (15).
   */
  mfaRecentMinutes?: number;
  /** Error monitoring records (default: PostgreSQL). */
  monitorStores?: MonitorStores;
  /** The uptime record (default: none). */
  uptime?: UptimeLog;
  /** Removal on request: the policy read (default: the tenant's). */
  removalPolicy?: AppDeps["removalPolicy"];
}

/** Plan 6's name for the same options. */
export type MakeAppOpts = AppOpts;

export async function makeApp(opts: AppOpts = {}) {
  const clock: Clock = {
    now: new Date(opts.start ?? "2026-03-01T08:00:00.000Z"),
    advance(ms) {
      this.now = new Date(this.now.getTime() + ms);
    },
  };
  let n = 0x1000;
  const logs: Record<string, unknown>[] = [];
  const rand = (k: number) => new Uint8Array(randomBytes(k));
  const fakes = opts.channels ?? fakeChannels();
  const sms = new RecordingSmsConnector();
  const deps: AppDeps = {
    db: opts.db ?? await createTestDb(),
    now: () => clock.now,
    newId: () => sequentialId(n++),
    randomBytes: rand,
    keyring: keyringFromKey(TEST_KEK, rand),
    log: (line) => logs.push(line),
    passwordCost: { N: 1024 },
    calendar: opts.calendar ?? notConnectedCalendar,
    documents: opts.documents ?? notConfiguredDocuments,
    access: opts.access ?? notConfiguredAccess,
    blobs: opts.blobs ?? memoryBlobStore(),
    receiptReader: opts.reader ?? nullReceiptReader,
    channels: fakes.ports,
    pdf: opts.pdf ?? textPdfRenderer(),
    authLimits: { ...TEST_AUTH_LIMITS, ...opts.authLimits },
    signInConnector: sms,
    requestLimits: { ...TEST_REQUEST_LIMITS, ...opts.requestLimits },
    trustProxyHops: opts.trustProxyHops ?? 0,
    signupEnabled: opts.signupEnabled ?? true,
    mfaRecentMinutes: opts.mfaRecentMinutes ?? 10 * 365 * 24 * 60,

    // Finance grants are held per entity; the subject names it.
    grantHolders: financeGrantHolders(() => clock.now.toISOString()),
    ...(opts.monitorStores === undefined ? {}
      : { monitorStores: opts.monitorStores }),
    ...(opts.uptime === undefined ? {} : { uptime: opts.uptime }),
    ...(opts.removalPolicy === undefined ? {}
      : { removalPolicy: opts.removalPolicy }),
  };
  const app = createApp(deps, opts.subjects === undefined ? {}
    : { subjects: opts.subjects });
  return { app, deps, clock, logs, fakes, sms };
}

export interface Res {
  status: number;
  body: any;
  text: string;
  headers: Headers;
}

async function toRes(r: Response): Promise<Res> {
  const text = await r.text();
  let body: unknown = null;
  try {
    body = text === "" ? null : JSON.parse(text);
  } catch {
    body = text;
  }
  return { status: r.status, body, text, headers: r.headers };
}

/** A GET whose body is read as bytes (binary downloads). */
export async function callBytes(app: Hono, token: string,
  companyId: string, path: string) {
  const r = await app.request(path, { headers: {
    authorization: `Bearer ${token}`, "x-company-id": companyId } });
  return { status: r.status, headers: r.headers,
    bytes: new Uint8Array(await r.arrayBuffer()) };
}

export async function call(
  app: Hono,
  token: string | null,
  companyId: string | null,
  method: string,
  path: string,
  body?: unknown,
  headers: Record<string, string> = {},
): Promise<Res> {
  const h: Record<string, string> = { ...headers };
  if (token !== null) h.authorization = `Bearer ${token}`;
  if (companyId !== null) h["x-company-id"] = companyId;
  if (body !== undefined) h["content-type"] = "application/json";
  const init: RequestInit = { method, headers: h };
  if (body !== undefined) init.body = JSON.stringify(body);
  return toRes(await app.request(path, init));
}

export interface Account {
  token: string;
  companyId: string;
  userId: string;
  email: string;
  password: string;
}

export async function signup(app: Hono, name: string): Promise<Account> {
  const email = `${name}@example.com`;
  const r = await call(app, null, null, "POST", "/v1/signup", {
    companyName: `${name} Trading LLC`, email, password: PASSWORD,
    displayName: `${name} Owner` });
  if (r.status !== 201) throw new Error(`signup ${r.status} ${r.text}`);
  return { token: r.body.token, companyId: r.body.memberships[0].companyId,
    userId: r.body.user.id, email, password: PASSWORD };
}

/**
 * Enrols and confirms TOTP with `token` (which stays a non-MFA
 * session), then advances the clock one step and signs in with a code.
 * Returns the code function and the new MFA session token.
 */
export async function enableMfa(app: Hono, clock: Clock,
  acct: { token: string; email: string; password?: string }) {
  const password = acct.password ?? PASSWORD;
  const code = await enrolOnly(app, clock, acct.token, password);
  clock.advance(30_000);
  const r = await login(app, acct.email, password, code());
  if (r.status !== 200) throw new Error(`mfa login ${r.status} ${r.text}`);
  return { code, token: r.body.token as string };
}

/** Enrol and confirm only; returns the code function. */
export async function enrolOnly(app: Hono, clock: Clock, token: string,
  password = PASSWORD) {
  const e = await call(app, token, null, "POST", "/v1/auth/mfa/enrol",
    { password });
  if (e.status !== 200) throw new Error(`enrol ${e.status} ${e.text}`);
  const secret = base32Decode(e.body.secret);
  const code = () => totpCode(secret, Math.floor(clock.now.getTime() / 1000));
  const c = await call(app, token, null, "POST", "/v1/auth/mfa/confirm",
    { code: code(), password });
  if (c.status !== 200) throw new Error(`confirm ${c.status} ${c.text}`);
  return code;
}

/** Bytes that sniff as a PDF and carry `marker` in clear. */
export function fakePdf(marker: string): Uint8Array {
  return new TextEncoder().encode(`%PDF-1.4\n% ${marker}\n%%EOF\n`);
}

/** POST /v1/files; throws unless 201. Returns the FileRef. */
export async function upload(app: Hono, token: string, companyId: string,
  name: string, bytes: Uint8Array): Promise<Record<string, any>> {
  const r = await call(app, token, companyId, "POST", "/v1/files",
    { name, contentBase64: Buffer.from(bytes).toString("base64") });
  if (r.status !== 201) throw new Error(`upload ${r.status} ${r.text}`);
  return r.body;
}

export function login(app: Hono, email: string, password: string,
  totp?: string): Promise<Res> {
  const body: Record<string, string> = { email, password };
  if (totp !== undefined) body.totp = totp;
  return call(app, null, null, "POST", "/v1/auth/login", body);
}

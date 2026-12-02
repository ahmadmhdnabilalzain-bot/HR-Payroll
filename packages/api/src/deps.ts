import { randomBytes as nodeRandomBytes, randomUUID } from "node:crypto";
import { DemoSmsConnector, type SmsConnector } from "./security/sms-connector";
import type { GrantHolders } from "./approvals/subjects";
import { notConfiguredPorts } from "./channels/not-configured";
import type { ChannelPorts } from "./channels/ports";
import { keyringFromKeys, type Keyring } from "./crypto/keyring";
import type { Db } from "./db/db";
import { financeGrantHolders } from "./ledger/grant-holders";
import { notConfiguredAccess, type AccessPort } from "./ports/access";
import { notConnectedCalendar, type CalendarPort } from "./ports/calendar";
import {
  notConfiguredDocuments,
  type DocumentPort,
} from "./ports/documents";
import { nullReceiptReader, type ReceiptReader } from "./receipts/reader";
import { unavailableRenderer, type PdfRenderer } from "./pdf/renderer";
import type { AuthLimits } from "./http/auth-throttle";
import { PRODUCTION_AUTH_LIMITS } from "./http/auth-throttle";
import {
  PRODUCTION_REQUEST_LIMITS,
  type RequestLimits,
} from "./http/request-limits";
import { DEFAULT_MFA_RECENT_MINUTES } from "./config-ops";
import type { UploadScanner } from "./files/scan";
import type { BlobStore } from "./storage/blob";
import type { MonitorStores } from "./monitor/store";
import type { UptimeLog } from "./monitor/uptime-log";

/** One structured log line. Never a request or response body. */
export type Logger = (line: Record<string, unknown>) => void;

/** Everything with side effects, injected so tests control it. */
export interface AppDeps {
  db: Db;
  now: () => Date;
  newId: () => string;
  randomBytes: (n: number) => Uint8Array;
  keyring: Keyring;
  log: Logger;
  passwordCost: { N: number };
  /** Plan 8 ports (Rulings 17 to 19): "not configured" by default. */
  calendar: CalendarPort;
  documents: DocumentPort;
  access: AccessPort;
  /** Encrypted receipt files. */
  blobs: BlobStore;
  /** OCR port (suggestions only). */
  receiptReader: ReceiptReader;
  /** Plan 13: email, WhatsApp, inbound mail, OIDC, HTTP and DNS. */
  channels: ChannelPorts;
  /** Letter PDFs (headless Chrome, or unavailable). */
  pdf: PdfRenderer;
  /** Who holds a finance grant (A1a); none until it is injected. */
  grantHolders?: GrantHolders;
  /** Sign-in throttling (default: the production limits). */
  authLimits?: AuthLimits;
  /** Where sign-in texts go. The demo keeps none (security/sms-connector). */
  signInConnector: SmsConnector;
  /** Per-user and per-company request limits (default: production). */
  requestLimits?: RequestLimits;
  /**
   * Trusted reverse proxies in front of the API (TRUST_PROXY_HOPS):
   * how X-Forwarded-For is read. 0 ignores the header.
   */
  trustProxyHops?: number;
  /**
   * Whether `POST /v1/signup` may create a company. Closed unless
   * `true`: a missing value never opens it.
   */
  signupEnabled?: boolean;
  /**
   * How new a code check must be for a `recentMfa` route, in minutes
   * (MFA_RECENT_MINUTES). Default 15.
   */
  mfaRecentMinutes?: number;
  /** Error monitoring records (default: PostgreSQL, migration 2093). */
  monitorStores?: MonitorStores;
  /** This process's uptime record (the probes write it). */
  uptime?: UptimeLog;
  /**
   * Whether removal on request is on for a company (default: the
   * tenant setting `retention.removalOnRequest`, OFF unless set).
   */
  removalPolicy?: (tx: Db, companyId: string) => Promise<boolean>;
  /**
   * Upload scanner (default: none, so uploads are not scanned). When
   * one is configured, an error or timeout refuses the upload.
   */
  uploadScanner?: UploadScanner;
}

/** What handlers get: everything but the raw database. */
export type HandlerDeps = Omit<AppDeps, "db">;

/** scrypt N = 2^16 for production (128 * N * r = 64 MiB per hash). */
export const PRODUCTION_PASSWORD_COST = { N: 65536 };

/** Optional production ports (default: not configured, unavailable). */
export interface SystemExtras {
  channels?: ChannelPorts;
  pdf?: PdfRenderer;
  trustProxyHops?: number;
  signupEnabled?: boolean;
  mfaRecentMinutes?: number;
  /** Older master keys, newest first: they open, never seal. */
  previousMasterKeys?: Uint8Array[];
  /** The uptime record the probes write and the IT seat reads. */
  uptime?: UptimeLog;
}

/** The real clock, ids, randomness and stdout JSON log. */
export function systemDeps(db: Db, kek: Uint8Array, blobs: BlobStore,
  extra: SystemExtras = {}): AppDeps {
  const randomBytes = (n: number) => new Uint8Array(nodeRandomBytes(n));
  return {
    db,
    now: () => new Date(),
    newId: () => randomUUID(),
    randomBytes,
    keyring: keyringFromKeys([kek, ...(extra.previousMasterKeys ?? [])],
      randomBytes),
    log: (line) => process.stdout.write(`${JSON.stringify(line)}\n`),
    passwordCost: PRODUCTION_PASSWORD_COST,
    calendar: notConnectedCalendar,
    documents: notConfiguredDocuments,
    access: notConfiguredAccess,
    blobs,
    receiptReader: nullReceiptReader,
    channels: extra.channels ?? notConfiguredPorts({
      publicApiBaseUrl: null, publicAppBaseUrl: null }),
    pdf: extra.pdf ?? unavailableRenderer(),
    authLimits: PRODUCTION_AUTH_LIMITS,
    signInConnector: new DemoSmsConnector(),
    requestLimits: PRODUCTION_REQUEST_LIMITS,
    trustProxyHops: extra.trustProxyHops ?? 0,
    signupEnabled: extra.signupEnabled ?? false,
    mfaRecentMinutes: extra.mfaRecentMinutes ?? DEFAULT_MFA_RECENT_MINUTES,
    ...(extra.uptime === undefined ? {} : { uptime: extra.uptime }),

    // A finance grant is held on an entity; the subject names it.
    grantHolders: financeGrantHolders(() => new Date().toISOString()),
  };
}

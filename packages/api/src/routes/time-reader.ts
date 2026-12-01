import type {
  DeviceRegistryInput,
  DeviceRegistryQuery,
  ReaderSyncLogQuery,
  ReaderSyncRequest,
  ReaderSyncRun,
} from "@payroll/contract";
import { retryPlan } from "@payroll/time-client/reader";
import type { AppDeps } from "../deps";
import { register, type App, type ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import { audit, co, nowIso } from "../time/ctx";
import {
  health,
  insertRegistry,
  iso,
  listRegistry,
  listRuns,
  lockedReader,
  retryableRun,
  toLogEntry,
  toRegistryEntry,
} from "../time/reader-store";
import { runOnce, type RunCtx } from "../time/reader-sync";

type IdCtx<B> = ReqCtx<B, unknown, { id: string }>;

const runCtx = (ctx: ReqCtx): RunCtx => ({ companyId: co(ctx),
  actorId: ctx.user!.id, now: nowIso(ctx), newId: ctx.deps.newId });

/** Counts and the outcome only: never a person code or a raw line. */
const runData = (r: ReaderSyncRun) => ({ status: r.status,
  count: r.matched, duplicateCount: r.duplicates,
  errorCount: r.errors.length });

async function listDevices(ctx: ReqCtx<unknown, DeviceRegistryQuery>) {
  const page = await listRegistry(ctx.tx, co(ctx), ctx.query);
  return { items: page.items.map(toRegistryEntry),
    truncated: page.truncated, next: page.next };
}

async function registerDevice(ctx: ReqCtx<DeviceRegistryInput>) {
  const r = await insertRegistry(ctx.tx, { id: ctx.deps.newId(),
    companyId: co(ctx), userId: ctx.user!.id, now: nowIso(ctx),
    body: ctx.body });
  await audit(ctx, "reader-device.registered", "reader-device", r.id,
    { status: r.active ? "active" : "inactive" });
  return toRegistryEntry(r);
}

/** One run from the reader's cursor to now. */
async function sync(ctx: ReqCtx<ReaderSyncRequest>) {
  const reader = await lockedReader(ctx.tx, co(ctx), ctx.body.deviceCode);
  const r = await runOnce(ctx.tx, runCtx(ctx), { reader, attempt: 1,
    retryOf: null, until: nowIso(ctx),
    cursor: reader.sync_cursor === null ? null : iso(reader.sync_cursor) });
  await audit(ctx, "reader-sync.ran", "reader-sync-run", r.id,
    runData(r));
  return r;
}

async function list(ctx: ReqCtx<unknown, ReaderSyncLogQuery>) {
  const page = await listRuns(ctx.tx, co(ctx), ctx.query);
  return { items: page.items.map(toLogEntry), truncated: page.truncated,
    next: page.next };
}

/** The failed run's span again, with the next attempt number. */
async function retry(ctx: IdCtx<unknown>) {
  const failed = await retryableRun(ctx.tx, co(ctx), ctx.params.id);
  const plan = retryPlan(Number(failed.attempt));
  if (!plan.canRetry) throw new ApiError("READER_RUN_NOT_RETRYABLE");
  const reader = await lockedReader(ctx.tx, co(ctx), failed.device_code);
  const r = await runOnce(ctx.tx, runCtx(ctx), { reader,
    attempt: plan.nextAttempt, retryOf: failed.id,
    until: iso(failed.until_at),
    cursor: failed.cursor_before === null ? null
      : iso(failed.cursor_before) });
  await audit(ctx, "reader-sync.retried", "reader-sync-run", r.id,
    { ...runData(r), supersedes: failed.id });
  return r;
}

async function readHealth(ctx: ReqCtx) {
  return health(ctx.tx, co(ctx), nowIso(ctx));
}

export function registerTimeReaderRoutes(app: App, deps: AppDeps): void {
  register(app, deps, "listReaderDevices", listDevices);
  register(app, deps, "registerReaderDevice", registerDevice);
  register(app, deps, "runReaderSync", sync);
  register(app, deps, "listReaderSyncRuns", list);
  register(app, deps, "retryReaderSync", retry);
  register(app, deps, "getReaderHealth", readHealth);
}

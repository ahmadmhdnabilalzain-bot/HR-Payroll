import type { TimeFlowCtx } from "./conformance-time";

/**
 * One happy-path call per live reader sync route. A reader whose code
 * holds OFFLINE fails its first try (reader-sync.ts), so the retry has
 * a failed run to try again at any hour.
 */
export async function readerFlow(f: TimeFlowCtx): Promise<void> {
  const { hit, owner, c } = f;
  await hit("registerReaderDevice", owner, c, {}, { code: "DEMO-OFFLINE-1",
    site: "Head office", kind: "face" });
  await hit("listReaderDevices", owner, c);
  const run = await hit("runReaderSync", owner, c, {},
    { deviceCode: "DEMO-OFFLINE-1" });
  await hit("listReaderSyncRuns", owner, c, {}, undefined,
    { query: "?status=failed" });
  await hit("retryReaderSync", owner, c, { id: run.body.id as string });
  await hit("getReaderHealth", owner, c);
}

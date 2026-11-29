/**
 * The SDK options both runtimes share. Everything that could collect
 * personal or pay data is switched off here, and again by the event
 * builder, so one layer failing does not leak.
 */
import type { NodeOptions } from "@sentry/node";
import type { MonitorConfig } from "./config";
import {
  guard,
  scrubEvent,
  scrubTransaction,
  type ScrubOptions,
} from "./event";

/** What the SDK collects by default, all off. v11 replaced the old
 * `sendDefaultPii` flag with this block; every part is closed. */
type DataCollection = NonNullable<NodeOptions["dataCollection"]>;

const NO_DATA: DataCollection = {
  userInfo: false,
  cookies: false,
  httpHeaders: false,
  httpBodies: [],
  urlQueryParams: false,
  graphQL: { document: false, variables: false },
  genAI: { inputs: false, outputs: false },
  mcp: { inputs: false, outputs: false },
  databaseQueryData: false,
  queues: false,
  stackFrameVariables: false,
  frameContextLines: 0,
};

/** Options for `Sentry.init`, minus the integrations each runtime adds. */
export function sharedOptions(
  cfg: MonitorConfig,
  scrub: ScrubOptions,
  onDrop?: (reason: string) => void,
) {
  const opts: ScrubOptions = { ...scrub, tenant: cfg.tenant };
  const event = guard((e: unknown) => scrubEvent(e, opts), onDrop);
  const transaction = guard((e: unknown) => scrubTransaction(e, opts),
    onDrop);
  return {
    dsn: cfg.dsn,
    environment: cfg.environment,
    release: cfg.release,
    sampleRate: cfg.errorSampleRate,
    tracesSampleRate: cfg.tracesSampleRate,
    dataCollection: NO_DATA,
    maxBreadcrumbs: 0,
    attachStacktrace: true,
    sendClientReports: false,
    defaultIntegrations: false as const,
    // The SDK types name their own event shapes; the builder reads them
    // as plain objects and returns the same fields.
    beforeSend: (e: any, hint?: { attachments?: unknown[] }): any => {
      if (hint !== undefined) hint.attachments = [];
      return event(e);
    },
    beforeSendTransaction: (e: any): any => transaction(e),
    // No breadcrumb is ever kept: clicks, console lines, requests and
    // navigation all carry values.
    beforeBreadcrumb: () => null,
  };
}

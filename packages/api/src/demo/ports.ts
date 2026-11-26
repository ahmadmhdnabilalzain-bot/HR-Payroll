import { notConfiguredPorts } from "../channels/not-configured";
import {
  HttpFailure,
  type ChannelPorts,
  type EmailMessage,
  type HttpRequest,
  type SendOutcome,
  type WaTemplateMessage,
  type WaTextMessage,
} from "../channels/ports";

/** What the demo "sent": kept in memory, never delivered. */
export interface DemoOutbox {
  email: EmailMessage[];
  whatsapp: (WaTemplateMessage | WaTextMessage)[];
  /** HTTP requests the app tried; each was refused. */
  refusedHttp: { method: string; url: string }[];
}

/** Bounded, so a long-running demo server cannot grow without limit. */
const KEEP = 200;

function keep<T>(list: T[], x: T): void {
  list.push(x);
  if (list.length > KEEP) list.shift();
}

/**
 * Every channel as an in-memory fake. Email and WhatsApp report
 * "sent" into the outbox so the features can be shown; HTTP always
 * fails with NETWORK (webhooks, OIDC, calendars), no host resolves,
 * SSO is not configured. No adapter here opens a socket.
 */
export function demoChannelPorts(): { ports: ChannelPorts;
  outbox: DemoOutbox } {
  const outbox: DemoOutbox = { email: [], whatsapp: [], refusedHttp: [] };
  const base = notConfiguredPorts({ publicApiBaseUrl: null,
    publicAppBaseUrl: null });
  let n = 0;
  const sent = (ch: string): SendOutcome => ({ status: "sent",
    providerMessageId: `demo-${ch}-${++n}` });
  const wa = async (m: WaTemplateMessage | WaTextMessage) => {
    keep(outbox.whatsapp, m);
    return sent("whatsapp");
  };
  const ports: ChannelPorts = { ...base,
    http: { send: async (r: HttpRequest) => {
      keep(outbox.refusedHttp, { method: r.method, url: r.url });
      throw new HttpFailure("NETWORK");
    } },
    email: { configured: true, send: async (m) => {
      keep(outbox.email, m);
      return sent("email");
    } },
    whatsapp: { configured: true, sendTemplate: wa, sendText: wa },
    resolveHost: async () => [],
    resolveTxt: async () => [] };
  return { ports, outbox };
}

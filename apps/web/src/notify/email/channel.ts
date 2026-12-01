import type {
  DeliveryStatus,
  MessageChannelDescription,
  MessageIntent,
  MessagingChannel,
  PrepareResult,
  Prepared,
  SendRecord,
} from "../port";
import {
  DEFAULT_LINK,
  DIGEST_KIND,
  EMAIL_KINDS,
  fill,
  looksLikeMoney,
  MONEY_NAME,
  TEMPLATES,
  type EmailKind,
  type MailKind,
} from "./templates";

export const DEMO_LABEL = "Demo mailbox";
export const UNREACHABLE_SUFFIX = "@demo-unreachable.example";
export const ADDRESS_SHAPE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** An in-app link: a hash route inside this app, nothing else. */
export const IN_APP_LINK = /^#\/\S*$/;

/**
 * The link a mail's footer and mailbox row point back to. Only an in-app
 * link ("#/...") is used; any other value (a javascript: or an outside
 * address) falls back to the default link for the kind.
 */
export const linkOf = (kind: MailKind, params: Readonly<Record<string,
  string>>): string => {
  const link = params.link;
  return link !== undefined && IN_APP_LINK.test(link)
    ? link : DEFAULT_LINK[kind];
};

export const referenceOf = (seq: number): string =>
  `EML-${String(seq).padStart(4, "0")}`;

/**
 * The Demo mailbox: simulated, no network, no clock. Prepare checks the
 * address, the template and that only declared, money-free parameters
 * are given. Send always returns "queued"; status is decided by the
 * address alone, so it is the same every time.
 */
export function demoMailbox(): MessagingChannel {
  return {
    describe(): MessageChannelDescription {
      return { id: "demo-mailbox", simulated: true,
        labelKey: DEMO_LABEL, helpKey: "Nothing is sent to a real address." };
    },
    prepare(i: MessageIntent): PrepareResult {
      const known: readonly string[] = [...EMAIL_KINDS, DIGEST_KIND];
      if (!known.includes(i.kind)) {
        return { ok: false, code: "unknown-kind" };
      }
      const t = TEMPLATES[i.kind as EmailKind];
      if (!ADDRESS_SHAPE.test(i.to.trim())) {
        return { ok: false, code: "bad-address" };
      }
      for (const k of Object.keys(i.params)) {
        if (MONEY_NAME.test(k)) return { ok: false, code: "money-param" };
        if (!t.params.includes(k)) {
          return { ok: false, code: "param-not-declared" };
        }
      }
      for (const k of t.params) {
        const v = i.params[k];
        if (v === undefined || v.trim() === "") {
          return { ok: false, code: "param-missing" };
        }
        if (looksLikeMoney(v)) return { ok: false, code: "money-value" };
      }
      const p = i.params;
      const prepared: Prepared = { kind: i.kind, to: i.to.trim(),
        subject: { en: fill(t.en.subject, p), ar: fill(t.ar.subject, p) },
        body: { en: fill(t.en.body, p), ar: fill(t.ar.body, p) },
        reference: referenceOf(i.seq) };
      return { ok: true, prepared };
    },
    send(p: Prepared): SendRecord {
      return { reference: p.reference, state: "queued",
        channel: "demo-mailbox", simulated: true };
    },
    status(r: SendRecord, p: Prepared): DeliveryStatus {
      return p.to.toLowerCase().endsWith(UNREACHABLE_SUFFIX)
        ? { reference: r.reference, state: "failed",
          reason: "demo-unreachable" }
        : { reference: r.reference, state: "delivered", reason: "" };
    },
  };
}

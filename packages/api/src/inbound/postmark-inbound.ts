import { timingSafeEqual } from "node:crypto";
import { z } from "zod";
import type {
  AuthVerdictT,
  InboundEmail,
  InboundEmailAdapter,
} from "../channels/ports";
import { ApiError } from "../http/errors";
import { parseAuthResults, parseReceivedSpf } from "./auth-results";

// The research READ that Postmark's inbound payload has From, Subject,
// TextBody, HtmlBody, base64 attachments, headers with SPF, DKIM and
// spam results, and MailboxHash. UNVERIFIED (general knowledge, one
// file): the exact names FromFull.Email, MessageID, Headers[{Name,
// Value}], Attachments[{Name, Content, ContentType, ContentLength}],
// the Authentication-Results and Received-SPF formats, and Basic
// credentials on the hook URL.

const Payload = z.object({
  MessageID: z.string().min(1).max(500),
  FromFull: z.object({ Email: z.string().min(3).max(254) }),
  MailboxHash: z.string().min(1).max(200),
  Subject: z.string().max(5000).default(""),
  TextBody: z.string().max(2_000_000).default(""),
  Headers: z.array(z.object({ Name: z.string(), Value: z.string() }))
    .max(500).default([]),
  Attachments: z.array(z.object({ Name: z.string().max(255),
    Content: z.string(), ContentType: z.string().max(255) }))
    .max(50).default([]),
});

const VERDICTS: readonly AuthVerdictT[] = ["pass", "fail", "softfail",
  "neutral", "none"];
const verdict = (v: string | undefined): AuthVerdictT => {
  if (v === undefined) return "none";
  const x = v.toLowerCase() as AuthVerdictT;
  return VERDICTS.includes(x) ? x : "unknown";
};

type Auth = InboundEmail["auth"];

const UNVERIFIED: Auth = { spf: "none", dkim: "none", dmarc: "none",
  spfDomain: null, dkimDomain: null };

const topmost = (headers: { Name: string; Value: string }[], name: string) =>
  headers.find((h) => h.Name.toLowerCase() === name)?.Value;

/** The domain of an address value (`a@b.test` or `b.test`), or null. */
function domainOfValue(v: string | undefined): string | null {
  if (v === undefined || v === "") return null;
  const d = v.slice(v.lastIndexOf("@") + 1).toLowerCase();
  return d === "" ? null : d;
}

/** Results of the provider's own Authentication-Results (RFC 8601). */
function fromAuthResults(value: string): Auth {
  const { results } = parseAuthResults(value);
  const first = (m: string) => results.find((r) => r.method === m);
  const spf = first("spf");
  // Several DKIM signatures are common: a passing one counts.
  const dkim = results.find((r) => r.method === "dkim" &&
    r.result === "pass") ?? first("dkim");
  return { spf: verdict(spf?.result), dkim: verdict(dkim?.result),
    dmarc: verdict(first("dmarc")?.result),
    spfDomain: domainOfValue(spf?.props["smtp.mailfrom"]),
    dkimDomain: domainOfValue(dkim?.props["header.d"] ??
      dkim?.props["header.i"]) };
}

/**
 * Only results the provider itself added count (review I1, R1): the
 * topmost Authentication-Results, only when its authserv-id is the
 * configured one, parsed per RFC 8601 (comments dropped, each verdict
 * read from its own clause's `method=result`, properties from that
 * clause only). Else, with no Authentication-Results, the topmost
 * Received-SPF when its `receiver=` is that id or an address at it.
 * Postmark's documented samples carry Received-SPF with `receiver=`
 * set to the inbound address at `inbound.postmarkapp.com` and no
 * Authentication-Results (VERIFIED from Postmark's docs, 2026-11-26);
 * the header order and whether Postmark strips inbound copies of its
 * headers are UNVERIFIED. Anything else, or no configured id, is
 * unverified: "none" everywhere, flagged for review, never a pass.
 */
export function readAuthHeaders(headers: { Name: string; Value: string }[],
  authservId: string | null): Auth {
  if (authservId === null) return UNVERIFIED;
  const id = authservId.toLowerCase();
  const ar = topmost(headers, "authentication-results");
  if (ar !== undefined) {
    return parseAuthResults(ar).servId === id ? fromAuthResults(ar)
      : UNVERIFIED;
  }
  const rspf = topmost(headers, "received-spf");
  if (rspf === undefined) return UNVERIFIED;
  const r = parseReceivedSpf(rspf);
  const mine = r.receiver !== null &&
    (r.receiver === id || r.receiver.endsWith(`@${id}`));
  return mine ? { ...UNVERIFIED, spf: verdict(r.result) } : UNVERIFIED;
}

function sameText(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export function postmarkInbound(cfg: { basicAuth: string;
  authservId: string | null })
  : InboundEmailAdapter {
  const want = `Basic ${Buffer.from(cfg.basicAuth).toString("base64")}`;
  return {
    configured: true,
    authenticate: (h) => sameText(h ?? "", want),
    parse(json) {
      const p = Payload.safeParse(json);
      if (!p.success) throw new ApiError("INBOUND_PAYLOAD_INVALID");
      const d = p.data;
      return { messageId: d.MessageID, from: d.FromFull.Email,
        mailboxHash: d.MailboxHash, subject: d.Subject, text: d.TextBody,
        auth: readAuthHeaders(d.Headers, cfg.authservId),
        attachments: d.Attachments.map((a) => ({ name: a.Name,
          contentType: a.ContentType,
          bytes: new Uint8Array(Buffer.from(a.Content, "base64")) })) };
    },
  };
}

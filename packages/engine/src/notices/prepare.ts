import { addressTail, normalAddress, recipientLabel, addressWhy }
  from "./address";
import { acceptsKind, NC_CHANNELS, statusOf } from "./channels";
import { bodyWhy, NC_AMOUNT_PARAMS } from "./body-guard";
import { fillText, linkFor, NC_BODY, NC_PARAMS } from "./words";
import type {
  NcChannelDescription,
  NcChannelId,
  NcCode,
  NcIntent,
  NcPrepared,
  NcPrepareResult,
  NcStatus,
  NoticeChannel,
} from "./types";

/**
 * Prepare one notice for a connector: the checks, the body in both
 * languages, the protected link (payslip-ready only), the recipient's
 * last four digits and the fictional wire line. Plain functions of their
 * inputs: no clock, no randomness, no network.
 */
const messageRef = (seq: number): string =>
  `NTC-${String(seq).padStart(4, "0")}`;

export function prepareNotice(i: NcIntent): NcPrepareResult {
  if (!Number.isInteger(i.seq) || i.seq < 1) {
    return { ok: false, code: "NC_SEQ" };
  }
  if (!acceptsKind(i.channel, i.kind)) {
    return { ok: false, code: "NC_CHANNEL_REFUSED" };
  }
  const addr = addressWhy(i.channel, i.to);
  if (addr !== null) return { ok: false, code: addr };
  const params = whyParams(i.kind, i.params);
  if (params !== null) return { ok: false, code: params };
  const reference = messageRef(i.seq);
  const to = normalAddress(i.channel, i.to);
  const link = i.kind === "payslip-ready" ? linkFor(reference) : null;
  const fill = (lang: "en" | "ar"): string => fillText(NC_BODY[i.kind][lang],
    { ...i.params, link: link ?? "" });
  const body = { en: fill("en"), ar: fill("ar") };
  const guard: NcCode | null = bodyWhy(body.en + " " + body.ar, i.params);
  if (guard !== null) return { ok: false, code: guard };
  const prepared: NcPrepared = { kind: i.kind, channel: i.channel, to,
    recipient: recipientLabel(i.channel, to), body, link, reference,
    wire: wireLine(i.channel, reference, to) };
  return { ok: true, prepared };
}

/** Why the parameters are wrong, or null. Amount names are refused. */
function whyParams(k: NcIntent["kind"], p: Readonly<Record<string, string>>)
  : NcCode | null {
  const allowed = NC_PARAMS[k];
  for (const key of Object.keys(p)) {
    if (!allowed.includes(key)) {
      return NC_AMOUNT_PARAMS.includes(key.toLowerCase()) ? "NC_BODY_AMOUNT"
        : "NC_PARAM_UNKNOWN";
    }
  }
  for (const key of allowed) {
    const v = p[key];
    if (v === undefined) return "NC_PARAM_MISSING";
    if (v.trim() === "") return "NC_PARAM_EMPTY";
  }
  return null;
}

/** The line a Demo connector shows for the message (fictional). */
function wireLine(ch: NcIntent["channel"], ref: string, to: string): string {
  return `[demo] ${NC_CHANNELS[ch].name} <- ${ref} to ...${addressTail(to)}`;
}

/** The connector's answer for a notice it has taken: a demo rule. */
export const statusFor = (p: NcPrepared): NcStatus =>
  statusOf(p.reference, addressTail(p.to));

/** The connector as the one channel interface: its four calls. A notice
 * is always prepared for the connector named here, whatever the intent
 * says, so a connector can never take a message meant for another. */
export const noticeChannelOf = (id: NcChannelId): NoticeChannel => ({
  describe: (): NcChannelDescription => NC_CHANNELS[id],
  prepare: (i) => prepareNotice({ ...i, channel: id }),
  send: (p) => ({ reference: p.reference, state: "queued" }),
  status: (p) => statusFor(p),
});

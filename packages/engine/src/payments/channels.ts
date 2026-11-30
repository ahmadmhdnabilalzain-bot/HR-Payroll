import {
  demoBankResult,
  demoFunds,
  demoReference,
  demoStatus,
} from "./demo";
import { checkManifest, preparePackage } from "./package";
import {
  PaymentError,
  type BankResultLine,
  type ChannelDescription,
  type ChannelId,
  type ChannelSetting,
  type FundsReport,
  type LineStatus,
  type PackageManifest,
  type PaymentChannel,
  type PaymentPackage,
  type SentBatch,
  type StatusReport,
  type SubmissionRecord,
} from "./types";

/* eslint-disable no-control-regex */
const UNSAFE = /[\u0000-\u001f\u007f‪-‮⁦-⁩]/g;

/**
 * A reference a person typed: cleaned, 2 to 80 characters. Nothing is
 * guessed; an empty or too short one is refused.
 */
export function cleanReference(raw: string | undefined): string {
  const ref = (raw ?? "").replace(UNSAFE, " ").trim().slice(0, 80);
  if (ref.length === 0) {
    throw new PaymentError("NEED_REFERENCE",
      "Type the reference you were given");
  }
  if (ref.length < 2) {
    throw new PaymentError("BAD_REFERENCE", "The reference is too short");
  }
  return ref;
}

const base = (id: ChannelId, s: ChannelSetting) => ({ id, name: s.name });

/** A channel that cannot see the payer's side: every line is pending. */
function pending(reference: string, m: PackageManifest): StatusReport {
  checkManifest(m);
  return { reference, final: m.lines.length === 0,
    lines: m.lines.map((l): LineStatus => ({ line: l.line, fils: l.fils,
      state: "pending", reason: "" })) };
}

/** A channel that cannot see the payer's account does not guess. */
function unknownFunds(m: PackageManifest): FundsReport {
  checkManifest(m);
  return { state: "unknown", total: m.total, simulated: false };
}

/**
 * Today's behaviour: the file is downloaded and a named person uploads
 * it where the payer says, then records the reference they were given.
 * Nothing is sent by the product; the result is typed in afterwards.
 */
export function fileDownloadChannel(s: ChannelSetting): PaymentChannel {
  const description: ChannelDescription = { ...base("file-download", s),
    kind: "file-download", simulated: false, sendsByItself: false,
    referenceTyped: true, labelKey: "send.fileDownload",
    helpKey: "help.fileDownload",
    humanSteps: ["step.download", "step.upload", "step.recordRef"] };
  return {
    describe: () => description,
    prepare: preparePackage,
    async submit(_p, i): Promise<SubmissionRecord> {
      return { reference: cleanReference(i.reference), state: "recorded",
        channel: "file-download", simulated: false };
    },
    status: async (ref, m) => pending(ref, m),
    funds: async (m) => unknownFunds(m),
  };
}

export interface EmailDraft {
  /** The attachment's name: the issued file's own name. */
  attachmentName: string;
  subject: string;
  body: string;
}

/**
 * The text of an email a person sends with the file attached. Nothing
 * is sent and no address is chosen here. Money is written from integer
 * fils, never from a float.
 */
export function draftEmail(p: PaymentPackage): EmailDraft {
  const m = p.manifest;
  const whole = (m.total / 100n).toString();
  const frac = (m.total % 100n).toString().padStart(2, "0");
  return { attachmentName: m.fileName,
    subject: `Payment file ${m.fileName}`,
    body: [
      "Please find the file attached.",
      `File: ${m.fileName}`,
      `Payments: ${m.count}`,
      `Total: AED ${whole}.${frac}`,
      `File fingerprint (SHA-256): ${m.fileHash}`,
      "Please reply with the reference you give this file.",
    ].join("\n") };
}

/**
 * Builds the email text (`draftEmail`) and the attachment name only. The
 * product sends nothing: a named person sends the email and records the
 * reference they were given.
 */
export function emailToBranchChannel(s: ChannelSetting): PaymentChannel {
  const description: ChannelDescription = { ...base("email-to-branch", s),
    kind: "email", simulated: false, sendsByItself: false,
    referenceTyped: true, labelKey: "send.email", helpKey: "help.email",
    humanSteps: ["step.copyEmail", "step.attach", "step.sendEmail",
      "step.recordRef"] };
  return {
    describe: () => description,
    prepare: preparePackage,
    async submit(_p, i): Promise<SubmissionRecord> {
      return { reference: cleanReference(i.reference), state: "recorded",
        channel: "email-to-branch", simulated: false };
    },
    status: async (ref, m) => pending(ref, m),
    funds: async (m) => unknownFunds(m),
  };
}

/**
 * The demo and test channel. It accepts a file, returns a reference made
 * from the file's hash (no run of more than eight digits), and answers
 * `status` from a fixed rule: every line is paid, except the line
 * numbers the setting lists, which are rejected with the demo rule's
 * code. No clock, no randomness, no memory: the same manifest always
 * gets the same answer. Nothing leaves the process.
 */
export function sandboxChannel(s: ChannelSetting): PaymentChannel {
  const rule = { rejectLines: s.rejectLines, fundsShort: s.fundsShort };
  const description: ChannelDescription = { ...base("sandbox", s),
    kind: "demo", simulated: true, sendsByItself: true,
    referenceTyped: false, labelKey: "send.sandbox",
    helpKey: "help.sandbox", humanSteps: [] };
  return {
    describe: () => description,
    prepare: preparePackage,
    async submit(p): Promise<SubmissionRecord> {
      checkManifest(p.manifest);
      return { reference: demoReference(p.manifest.fileHash),
        state: "accepted", channel: "sandbox", simulated: true };
    },
    status: async (reference, m) => demoStatus(reference, m, rule),
    funds: async (m) => demoFunds(m, rule),
    results: async (_ref, sent) => demoBankResult(sent, rule),
  };
}

/**
 * What a host-to-host link must provide (the connector, built when the
 * institution is known: see LEDGER 24cb). The
 * transport is built by the API with the secret NAMED by the setting
 * resolved at call time; the value never appears in a type here.
 */
export interface HostToHostTransport {
  send(p: PaymentPackage): Promise<{ reference: string }>;
  report(reference: string, m: PackageManifest):
    Promise<readonly LineStatus[]>;
  /** Optional: without it funds stay `unknown`, never assumed. */
  funds?(m: PackageManifest): Promise<FundsReport>;
  /** Optional: the result lines, read with `matchResult`. */
  results?(reference: string, sent: SentBatch):
    Promise<readonly BankResultLine[]>;
}

/** Without a transport the channel exists on paper and refuses. */
export function hostToHostChannel(s: ChannelSetting,
  transport: HostToHostTransport | null = null): PaymentChannel {
  const description: ChannelDescription = { ...base("host-to-host", s),
    kind: "host-to-host", simulated: false, sendsByItself: true,
    referenceTyped: false, labelKey: "send.host", helpKey: "help.host",
    humanSteps: [] };
  const need = (): HostToHostTransport => {
    if (transport === null) {
      throw new PaymentError("NOT_CONNECTED",
        "No host-to-host link is connected for this company");
    }
    return transport;
  };
  return {
    describe: () => description,
    prepare: preparePackage,
    async submit(p): Promise<SubmissionRecord> {
      const { reference } = await need().send(p);
      return { reference: cleanReference(reference), state: "queued",
        channel: "host-to-host", simulated: false };
    },
    async status(reference, m): Promise<StatusReport> {
      checkManifest(m);
      const lines = await need().report(reference, m);
      return { reference, final: lines.length > 0 && lines.every((l) =>
        l.state === "paid" || l.state === "rejected"), lines };
    },
    async funds(m): Promise<FundsReport> {
      checkManifest(m);
      return transport?.funds === undefined ? unknownFunds(m)
        : transport.funds(m);
    },
    async results(reference, sent): Promise<readonly BankResultLine[]> {
      const t = need();
      if (t.results === undefined) {
        throw new PaymentError("NOT_CONNECTED",
          "This link does not send result lines");
      }
      return t.results(reference, sent);
    },
  };
}

export function channelFor(s: ChannelSetting,
  transport: HostToHostTransport | null = null): PaymentChannel {
  switch (s.id) {
    case "file-download": return fileDownloadChannel(s);
    case "email-to-branch": return emailToBranchChannel(s);
    case "sandbox": return sandboxChannel(s);
    case "host-to-host": return hostToHostChannel(s, transport);
  }
}

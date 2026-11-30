/**
 * The messaging channel's handlers (LEDGER 24cw, 24dn). The engine's
 * channel does the preparing and the status; this adds who may ask,
 * the records and the audit line. Nothing is ever sent to anyone: a
 * demo send records its outcome. No phone number, name, e-mail or
 * message text is stored, returned, logged or audited.
 */
import { createHash } from "node:crypto";
import type {
  MessagingDemoSend,
  MessagingOptInSet,
  MessagingSettingsPut,
} from "@payroll/contract";
import {
  MESSAGE_PARAMS,
  channelOf,
  checkDemoPhone,
  cleanPhone,
  phoneLast4,
  statusDemo,
  type MessageKind,
  type MessagingSetting,
  type NoticeKind,
} from "@payroll/engine";
import { auditFor } from "../audit/hr-audit";
import { Reply, type ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import {
  addLog,
  addOpt,
  addSetting,
  latestOpt,
  latestSetting,
  listLog,
  logByKey,
  nextSeq,
  type LogEntry,
  type OptRow,
  type SettingRow,
} from "./store";

const NOTICES: readonly NoticeKind[] = ["payslip-ready", "pay-paid",
  "leave-booked", "leave-declined"];

/** The greeting word: a send never carries the person's name. */
const GREETING = "Colleague";
/** A demo number the channel accepts; the real one is never kept. */
const PLACEHOLDER_PHONE = "+971500000000";
const LOG_LIMIT = 500;

const hashOf = (companyId: string, phone: string): string =>
  createHash("sha256").update(`${companyId}:${cleanPhone(phone)}`)
    .digest("hex");

const co = (ctx: ReqCtx): string => ctx.tenant!.companyId;

const optState = (employeeId: string | null, o: OptRow | null) =>
  ({ employeeId, optedIn: o?.optedIn ?? false,
    reachable: o?.optedIn === true && o.reachable, at: o?.at ?? null });

/** The caller's own opt-in. Another person's is never readable. */
export async function getOptIn(ctx: ReqCtx) {
  const emp = ctx.tenant!.employeeId;
  if (emp === null) return optState(null, null);
  return optState(emp, await latestOpt(ctx.tx, co(ctx), emp));
}

/** Opt in or out of notices on the caller's own phone. */
export async function setOptIn(ctx: ReqCtx<MessagingOptInSet>) {
  const emp = ctx.tenant!.employeeId;
  if (emp === null) throw new ApiError("MESSAGING_NO_EMPLOYEE");
  const company = co(ctx);
  const was = await latestOpt(ctx.tx, company, emp);
  const { optIn, phone } = ctx.body;
  let phoneHash: string | null = null;
  let reachable = false;
  if (optIn) {
    const bad = checkDemoPhone(phone ?? "");
    if (bad !== null) {
      throw new ApiError("MESSAGING_PHONE_INVALID", undefined,
        { reason: bad });
    }
    phoneHash = hashOf(company, phone!);
    const setting = await latestSetting(ctx.tx, company);
    reachable = !setting.unreachable.includes(phoneLast4(phone!));
    // The same choice again changes nothing and records nothing.
    if (was?.optedIn === true && was.phoneHash === phoneHash &&
      was.reachable === reachable) return optState(emp, was);
  } else if (was?.optedIn !== true) {
    return optState(emp, was);
  }
  const at = ctx.deps.now().toISOString();
  const id = ctx.deps.newId();
  await addOpt(ctx.tx, company, { id, employeeId: emp, optedIn: optIn,
    phoneHash, reachable, by: ctx.user!.id, at });
  await auditFor(ctx, "messaging_opt", "messaging.opt.set", id,
    { employeeId: emp, optedIn: optIn });
  return optState(emp, { optedIn: optIn, phoneHash, reachable, at });
}

const settingView = (r: SettingRow) => ({ version: r.version,
  channel: r.channel,
  notices: Object.fromEntries(NOTICES.map((k) =>
    [k, r.notices[k] === true])),
  unreachable: [...r.unreachable], setBy: r.setBy, setAt: r.setAt });

export async function getSettings(ctx: ReqCtx) {
  return settingView(await latestSetting(ctx.tx, co(ctx)));
}

/** A new version; a repeat of the current one changes nothing. */
export async function putSettings(ctx: ReqCtx<MessagingSettingsPut>) {
  const company = co(ctx);
  await ctx.tx.query("SELECT 1 FROM companies WHERE id = $1 FOR UPDATE",
    [company]);
  const was = await latestSetting(ctx.tx, company);
  const next = settingView({ ...was, channel: ctx.body.channel,
    notices: ctx.body.notices,
    unreachable: [...new Set(ctx.body.unreachable)].sort() });
  const same = JSON.stringify([was.channel, settingView(was).notices,
    settingView(was).unreachable]) === JSON.stringify([next.channel,
    next.notices, next.unreachable]);
  if (was.version > 0 && same) return settingView(was);
  if (ctx.body.expectedVersion !== was.version) {
    throw new ApiError("MESSAGING_SETTINGS_CHANGED", undefined,
      { current: String(was.version) });
  }
  const at = ctx.deps.now().toISOString();
  const row = { ...next, version: was.version + 1, setBy: ctx.user!.id,
    setAt: at };
  await addSetting(ctx.tx, company, row);
  await auditFor(ctx, "messaging_setting", "messaging.settings.set",
    ctx.deps.newId(), { version: row.version, msgChannel: row.channel,
      count: NOTICES.filter((k) => next.notices[k] === true).length });
  return row;
}

export async function listSendLog(ctx: ReqCtx) {
  return { items: await listLog(ctx.tx, co(ctx), LOG_LIMIT) };
}

/** The parameters a kind takes, from the send; null if one is missing. */
function paramsOf(b: MessagingDemoSend): Record<string, string> | null {
  const have: Record<string, string | undefined> = { name: GREETING,
    month: b.month, from: b.from, to: b.to };
  const out: Record<string, string> = {};
  for (const k of MESSAGE_PARAMS[b.kind as MessageKind]) {
    const v = have[k];
    if (v === undefined) return null;
    out[k] = v;
  }
  return out;
}

/**
 * Records a demo send. The channel's own rules decide the outcome; a
 * message to a person who has not opted in is refused. Repeating a key
 * returns the first answer. Nothing leaves the server.
 */
export async function demoSend(ctx: ReqCtx<MessagingDemoSend>) {
  const company = co(ctx);
  const b = ctx.body;
  const first = await logByKey(ctx.tx, company, b.key);
  if (first !== null) return new Reply(200, first);
  const [emp] = await ctx.tx.query<{ id: string }>(
    "SELECT id FROM employees WHERE id = $1 AND company_id = $2",
    [b.employeeId, company]);
  if (emp === undefined) throw new ApiError("NOT_FOUND");
  const opt = await latestOpt(ctx.tx, company, b.employeeId);
  if (opt?.optedIn !== true) throw new ApiError("MESSAGING_NOT_OPTED_IN");
  const row = await latestSetting(ctx.tx, company);
  if (b.kind !== "test-notice" && row.notices[b.kind] !== true) {
    throw new ApiError("MESSAGING_KIND_OFF");
  }
  const params = paramsOf(b);
  if (params === null) throw new ApiError("MESSAGING_PARAMS");
  await ctx.tx.query("SELECT 1 FROM companies WHERE id = $1 FOR UPDATE",
    [company]);
  const seq = await nextSeq(ctx.tx, company);
  const setting: MessagingSetting = { id: row.channel,
    unreachable: row.unreachable,
    notices: settingView(row).notices };
  const channel = channelOf(setting);
  const made = channel.prepare({ kind: b.kind, to: PLACEHOLDER_PHONE,
    params, seq });
  let state: LogEntry["state"] = "failed";
  let reason: LogEntry["reason"] = "not-connected";
  let reference = `MSG-${String(seq).padStart(4, "0")}`;
  if (made.ok) {
    reference = made.prepared.reference;
    const sent = channel.send(made.prepared);
    // The number is not kept: the demo reads reachability from the
    // choice made at opt-in, through the engine's own status rule.
    const s = statusDemo(sent, made.prepared, { unreachable:
      opt.reachable ? [] : [phoneLast4(made.prepared.to)] });
    ({ state, reason } = s);
  } else if (made.code !== "MSG_NOT_CONNECTED") {
    throw new ApiError("MESSAGING_PARAMS", undefined, { code: made.code });
  }
  const entry: LogEntry = { id: ctx.deps.newId(), seq, reference,
    employeeId: b.employeeId, kind: b.kind, channel: row.channel,
    simulated: channel.describe().simulated, state, reason,
    sentBy: ctx.user!.id, at: ctx.deps.now().toISOString() };
  await addLog(ctx.tx, company, b.key, entry);
  await auditFor(ctx, "messaging_send", "messaging.demo-sent", entry.id,
    { employeeId: b.employeeId, msgKind: b.kind, msgRef: reference,
      msgState: state, msgChannel: row.channel });
  return entry;
}

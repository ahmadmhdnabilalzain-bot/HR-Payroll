import {
  NC_CHANNEL_IDS,
  NC_KINDS,
  type NcChannelId,
  type NcCode,
  type NcKind,
} from "@payroll/engine";
import type { DemoData } from "../demo/data/types";
import { seatHolders } from "../demo/seats";
import { personFor } from "../demo/time-off";
import { useDemo } from "../demo/state";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { RUN } from "../ledger/sources";
import { CHAINS, nextStep, type Seat } from "../signoff/chain";
import { meOf, stampNow } from "../signoff/helpers";
import { stateOf } from "../leaveadv/model";
import { mayOptIn, mayWork } from "./access";
import { consentOf, settingOf, type NcDraft, type NcStep } from "./model";
import { replyOutcome, whyNot } from "./rules";

/** The seat a person sits in for a chain step, found from the roster. */
export function seatOfPerson(d: DemoData, id: string): Seat | null {
  if (id === personFor(d, "hr")) return "hr";
  if (id === personFor(d, "gm")) return "gm";
  const g = seatHolders(d)[id];
  return g !== undefined && g.includes("finance_officer") ? "finance"
    : null;
}

/** The person who holds a seat, for a request. */
export function holderOf(d: DemoData, seat: Seat): string | null {
  if (seat === "hr") return personFor(d, "hr");
  if (seat === "gm") return personFor(d, "gm");
  const h = Object.entries(seatHolders(d))
    .find(([, g]) => g.includes("finance_officer"));
  return h === undefined ? null : h[0];
}

/** The seat whose turn a waiting request is now. */
export function nextSeatOf(item: { chain: keyof typeof CHAINS;
  signs: readonly unknown[] }): Seat | null {
  const signs = item.signs as readonly ({ by: string; on: string } | null)[];
  const n = nextStep(signs);
  return n === null ? null : CHAINS[item.chain][n] ?? null;
}

/** Sample parts for a notice kind: a name, the pay month, leave dates. */
export function paramsFor(kind: NcKind, name: string)
  : Record<string, string> {
  switch (kind) {
    case "payslip-ready":
    case "pay-paid": return { name, month: RUN };
    case "test-notice": return { name };
    default: return { name, from: `${RUN}-03`, to: `${RUN}-07` };
  }
}

/** Everything a notice-channel screen reads, in one place. */
export function useNc() {
  const { data, state, dispatch } = useDemo();
  const { lang, t } = useLocale();
  const me = meOf(data, state);
  const log = state.noticeChannels.log;
  const setting = settingOf(log);
  const who = (id: string): string => data.employee(id).name[lang];
  const draft = (step: NcStep): NcDraft => ({ ...step, by: me,
    on: stampNow(data) } as NcDraft);
  const add = (step: NcStep): void => dispatch({ type: "nc-log",
    event: draft(step) });
  /** Why a step may not be taken now, or null: the same rules the
   * reducer applies, read before the step is sent. */
  const why = (step: NcStep): NcCode | null => whyNot(state,
    draft(step), state.noticeChannels.nextSeq);
  /** A reply as the person would send it. Refused replies are logged
   * with their code and the chain does not move; returns that code. */
  const reply = (employee: string, channel: NcChannelId, text: string)
    : NcCode | null => {
    const on = stampNow(data);
    const out = replyOutcome(state, employee, channel, text, on);
    dispatch({ type: "nc-log", event: { kind: "reply", employee, channel,
      text, step: null, subject: null, ref: "", code: null, by: employee,
      on } as NcDraft });
    return out.code;
  };
  return {
    data, state, lang, t, me, log, setting, who,
    work: mayWork(state),
    own: mayOptIn(state),
    on: setting.on,
    add,
    why,
    reply,
    /** The connector a kind is routed to. */
    routeOf: (k: NcKind): NcChannelId => setting.routes[k],
    consent: (employee: string, channel: NcChannelId) =>
      consentOf(log, employee, channel),
    mine: (channel: NcChannelId) => consentOf(log, me, channel),
    day: (iso: string): string => formatDate(iso.slice(0, 10), lang),
    time: (iso: string): string => iso.slice(11, 16),
    /** The sign-off requests a person may still answer. */
    waiting: (id: string) => {
      const item = state.leaveAdv.items.find((x) => x.id === id);
      return item !== undefined && stateOf(item) === "waiting" ? item
        : undefined;
    },
    channels: NC_CHANNEL_IDS,
    kinds: NC_KINDS,
  };
}

export type Nc = ReturnType<typeof useNc>;

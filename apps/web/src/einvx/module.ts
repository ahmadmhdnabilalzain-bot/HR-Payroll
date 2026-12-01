/**
 * The e-invoicing exchange (DEMO). Its switch is the finance switch
 * `einvx` (finswitch): off until HR or the General manager turns it on.
 * Two Setup-side pages, `#/einvx/outbox` and `#/einvx/log`.
 */
import { audit, defineModule, slice } from "../kernel/define";
import type { Area } from "../nav/types";
import { einvxAudit } from "./audit";
import {
  EINVX_INITIAL,
  reduceEinvx,
  type EinvxAction,
  type EinvxSlice,
} from "./state";
import { WORDS } from "./words";

declare module "../demo/state" {
  interface DemoState extends EinvxSlice {}
  interface ActionMap { einvx: EinvxAction }
  interface SectionMap { einvx: true }
}

const TYPES = {
  "einvx-send": true,
  "einvx-resend": true,
  "einvx-recheck": true,
} as const;

/** One Setup row of the exchange: HR and the General manager only. */
const NAV = (rest: string, en: readonly [string, string], keywords: string)
  : Area => ({
    id: `einvx.${rest}`, section: "setup", group: "connections",
    label: { en: en[0], ar: en[1] }, status: "live", archetype: "custom",
    roles: ["hr", "gm"], noIt: true,
    route: { section: "einvx", rest: [rest] }, keywords,
  });

export default defineModule({
  id: "einvx",
  title: "E-invoicing exchange",
  sections: ["einvx"],
  slices: () => [
    slice<EinvxAction>({ id: "einvx", initial: EINVX_INITIAL,
      types: TYPES, reduce: reduceEinvx }),
  ],
  areas: () => [{ group: "einvx", areas: [
    NAV("outbox", WORDS.outbox, "e-invoicing exchange outgoing invoices " +
      "demo الفواتير الصادرة"),
    NAV("log", WORDS.logNav, "e-invoicing exchange message log demo " +
      "سجل الرسائل"),
  ] }],
  audit: () => [audit<EinvxAction>(TYPES, (a, c) => einvxAudit(a, c))],
});

// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import { audit, defineModule, slice } from "../kernel/define";
import { finSwitchAudit } from "./audit";
import {
  reduceFinSwitch,
  FIN_SWITCH_INITIAL,
  type FinSwitchAction,
  type FinSwitchSlice,
} from "./state";
import { FIN_FEATURES, type FinFeature } from "./mirror";
import { FEATURE } from "./words";

declare module "../demo/state" {
  interface DemoState extends FinSwitchSlice {}
  interface ActionMap { finswitch: FinSwitchAction }
  interface SectionMap { "fin-switch": true }
}

const TYPES = { "fin-switch": true, "fin-switch-undo": true } as const;

/** The keywords per feature, English and Arabic, for the search index. */
const KEYWORDS: Record<FinFeature, string> = {
  connectors: "accounting connectors demo journal export erp package " +
    "موصلات المحاسبة قيود",
  filedrop: "reports sftp drop folder file demo schedule " +
    "التقارير SFTP ملفات",
  einvx: "e-invoicing einvoice exchange invoice demo network " +
    "الفواتير الإلكترونية تبادل",
};

/**
 * The switches of the three finance features (LEDGER 24fs). Each is off
 * until HR or the General manager switches it on. The three Setup rows
 * are the areas `finswitch.*`; `finAreaOn` (finswitch/mirror.ts) hides a
 * feature's own areas while its switch is off.
 */
export default defineModule({
  id: "finance-switch",
  title: "Finance features",
  sections: ["fin-switch"],
  slices: () => [
    slice<FinSwitchAction>({ id: "finswitch",
      initial: FIN_SWITCH_INITIAL, types: TYPES,
      reduce: reduceFinSwitch }),
  ],
  areas: () => [{ group: "finswitch", areas: FIN_FEATURES.map((f) => ({
    id: `finswitch.${f}`, section: "setup", group: "connections",
    label: { en: FEATURE[f].title.en, ar: FEATURE[f].title.ar },
    status: "live", archetype: "custom", roles: ["hr", "gm"],
    noIt: true, route: { section: "fin-switch", rest: [f] },
    keywords: KEYWORDS[f],
  })) }],
  audit: () => [audit<FinSwitchAction>(TYPES, (a, c) =>
    finSwitchAudit(a, c))],
});

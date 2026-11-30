// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import { audit, defineModule, slice } from "../kernel/define";
import type { Area } from "../nav/types";
import { entitiesAudit } from "./audit";
import {
  ENTITIES_ACTIONS,
  ENTITIES_INITIAL,
  reduceEntities,
  type EntitiesAction,
} from "./state";
import type { EntitiesSlice } from "./types";

declare module "../demo/state" {
  interface DemoState extends EntitiesSlice {}
  interface ActionMap { entities: EntitiesAction }
  interface SectionMap { entities: true }
}

const TYPES = Object.fromEntries(ENTITIES_ACTIONS.map((t) => [t, true])) as
  Record<EntitiesAction["type"], true>;

const OFFICE = ["hr", "gm"] as const;
const area = (id: string, section: Area["section"], group: string,
  en: string, ar: string, rest: string[], keywords: string): Area =>
  ({ id, section, group, label: { en, ar }, status: "live",
    archetype: "custom", roles: OFFICE, noIt: true,
    route: { section: "entities", rest }, keywords });

const AREAS: readonly Area[] = [
  area("entities.overview", "reports", "people", "All entities",
    "كل الكيانات", [], "group entities consolidated headcount payroll " +
    "cost trade licence companies chairman"),
  area("entities.profile", "setup", "data", "Entity profile",
    "ملف الكيان", ["profile"], "entity company profile letterhead trade " +
    "licence pay calendar cost centres establishment"),
  area("entities.rates", "pay", "changes", "Exchange rates",
    "أسعار الصرف", ["rates"], "exchange rates currency fx usd eur gbp " +
    "sar inr pkr php source date"),
  area("entities.pay", "pay", "changes", "Group pay",
    "رواتب المجموعة", ["pay"], "group pay currency payslip converted " +
    "rate pay date realised difference"),
  area("entities.ledger", "reports", "finance", "Entity ledger",
    "دفتر الكيان", ["ledger"], "entity ledger chart of accounts journals " +
    "trial balance base currency"),
  area("entities.moves", "people", "moves", "Moves between entities",
    "الانتقال بين الكيانات", ["moves"], "transfer staff move entity " +
    "company group cost centre"),
  area("entities.recharges", "pay", "changes", "Intercompany recharges",
    "إعادة التحميل بين الشركات", ["recharges"], "intercompany recharge " +
    "payable receivable journals pair"),
  area("setup.group-view", "setup", "data", "Group view",
    "عرض المجموعة", ["setup"], "group view switch entities multi " +
    "entity currency"),
];

export default defineModule({
  id: "entities",
  sections: ["entities"],
  slices: () => [
    slice<EntitiesAction>({ id: "entities", initial: ENTITIES_INITIAL,
      types: TYPES, reduce: reduceEntities }),
  ],
  areas: () => [{ group: "entities", areas: AREAS }],
  audit: () => [audit<EntitiesAction>(TYPES, (a, c) =>
    entitiesAudit(a, c))],
});

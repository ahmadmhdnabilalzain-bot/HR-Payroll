// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Area, NavCtx } from "../nav/types";
import { mayView, seatOfState } from "./access";

const OFFICE = ["hr", "gm"] as const;
const at = (...rest: string[]) => ({ section: "mfg" as const, rest });

const open = (c: NavCtx): number | null => {
  if (!mayView(seatOfState(c.state))) return null;
  const n = c.state.mfg.planned.filter((p) => p.state === "open").length;
  return n === 0 ? null : n;
};

const a = (id: string, en: string, ar: string, rest: string[],
  blurb: string, keywords: string, extra: Partial<Area> = {}): Area => ({
  id: `mfg.${id}`, section: "pay", group: "manufacturing",
  label: { en, ar }, status: "live", archetype: "custom", roles: OFFICE,
  noIt: true, route: at(...rest), blurb, keywords, ...extra });

/**
 * Manufacturing, under its own group of the pay section: the overview
 * with the OEE tile, parts, bills of materials, routings and work
 * centres, production orders, the material plan (MRP), capacity and
 * costing. HR and the General manager work here; the IT manager sees
 * no cost. The one count is the number of planned orders the last MRP
 * run suggested and nobody has acted on: this module's own number,
 * never a decision in the approvals inbox, so "Waiting for a decision"
 * does not move.
 */
export const AREAS: readonly Area[] = [
  a("overview", "Manufacturing", "التصنيع", [],
    "Orders, shortages, capacity and OEE at a glance.",
    "manufacturing production overview oee shop floor workshop factory"),
  a("parts", "Parts", "الأصناف المصنّعة", ["parts"],
    "Bought and made parts, with standard cost and lead time.",
    "manufacturing parts items components raw material sub assembly " +
    "finished goods standard cost lead time lot size"),
  a("boms", "Bills of materials", "قوائم المواد", ["boms"],
    "What each made part is built from, with versions and alternatives.",
    "bill of materials bom components versions alternatives scrap " +
    "where used multi level explode"),
  a("routings", "Routings and work centres", "المسارات ومراكز العمل",
    ["routings"], "The steps, times and rates that turn parts into goods.",
    "routing operations work centre work center labour rate overhead " +
    "subcontract supplier setup run time"),
  a("orders", "Production orders", "أوامر الإنتاج", ["orders"],
    "Draft, released, in progress and done, with material and cost.",
    "production order manufacturing order release issue reserve " +
    "material finished goods receipt scrap rework close wip"),
  a("mrp", "Material plan (MRP)", "تخطيط المواد", ["mrp"],
    "Net requirements from demand, stock and open orders.",
    "mrp material requirements planning net requirements demand " +
    "planned orders purchase request lead time shortage",
    { count: open }),
  a("capacity", "Capacity and schedule", "الطاقة والجدولة", ["capacity"],
    "Load on each work centre and a simple finite schedule.",
    "capacity load work centre finite schedule bottleneck overload " +
    "late orders utilisation"),
  a("costing", "Production costing", "تكلفة الإنتاج", ["costing"],
    "Standard against actual cost, and the variance of each order.",
    "production costing standard cost actual variance material usage " +
    "labour overhead absorbed wip work in progress"),
];

import type { AuditAddition } from "../demo/audit-state";
import type { AuditCtx } from "../kernel/define";
import { catOf } from "./model";
import type { AssetsAction } from "./state";
import { assetOf, runOf, world } from "./world";

/** Every decline says that a reason was given, never what it said. */
const GIVEN = " A reason was given.";

/**
 * The audit line for each step in the asset register: who did what to
 * which asset, run or category. It names the asset's tag, the run's
 * month and the category; never an amount. Called with the state from
 * before the action, so a step on something that exists reads its name
 * from the state, and a new one from the action.
 */
export function assetsAudit(a: AssetsAction, c: AuditCtx):
  AuditAddition | null {
  const w = world(c.s.assets);
  const { make, who } = c;
  const asset = (id: string): AuditAddition["subject"] => ({
    kind: "asset", id, label: assetOf(w, id)?.tag ?? "An asset" });
  const run = (id: string): AuditAddition["subject"] => ({
    kind: "depreciation-run", id, label: `Depreciation run ${
      runOf(w, id)?.month ?? ""}`.trim() });
  const month = (id: string): string => runOf(w, id)?.month ?? "";
  const cat = (id: Parameters<typeof catOf>[0]): AuditAddition["subject"] =>
    ({ kind: "asset-category", id, label: catOf(id).en });
  switch (a.type) {
    case "fa-asset-add": return make("assets.asset-added", "pay",
      { kind: "asset", id: "new", label: a.input.tag.trim().toUpperCase() },
      `${who} added fixed asset ${a.input.tag.trim().toUpperCase()}, ` +
      `${catOf(a.input.category).en}. Its acquisition posts to Accrued ` +
      "expenses until the supplier bill is matched by a person.");
    case "fa-asset-edit": return make("assets.asset-edited", "pay",
      asset(a.id), `${who} changed ${a.figures === null
        ? "the description, location or supplier"
        : "the details and figures"} of asset ` +
      `${assetOf(w, a.id)?.tag ?? ""}.`);
    case "fa-run-prepare": return make("assets.run-prepared", "pay",
      { kind: "depreciation-run", id: "new",
        label: `Depreciation run ${a.month}` },
      `${who} prepared the depreciation run for ${a.month}. Nothing is ` +
      "posted until a second person signs it off.");
    case "fa-run-withdraw": return make("assets.run-withdrawn", "pay",
      run(a.id), `${who} took back the depreciation run for ` +
      `${month(a.id)} before it was signed off.`);
    case "fa-run-decide": return make(a.verdict === "sign-off"
      ? "assets.run-signed-off" : "assets.run-declined", "pay", run(a.id),
    `${who} ${a.verdict === "sign-off" ? "signed off and posted"
      : "declined"} the depreciation run for ${month(a.id)}.` +
      (a.verdict === "decline" ? GIVEN : ""));
    case "fa-dispose": return make("assets.asset-disposed", "pay",
      asset(a.id), `${who} recorded the disposal of asset ` +
      `${assetOf(w, a.id)?.tag ?? ""} (${a.method}).`);
    case "fa-cat-ask": return make("assets.category-change-asked", "pay",
      cat(a.category), `${who} asked to change the useful life and ` +
      `residual percentage of ${catOf(a.category).en}. A second person ` +
      "signs it off; it affects assets added afterwards.");
    case "fa-cat-decide": {
      const ch = w.changes.find((x) => x.id === a.id);
      return make(a.verdict === "sign-off"
        ? "assets.category-change-signed-off"
        : "assets.category-change-declined", "pay",
      cat(ch?.category ?? "computer"), `${who} ${a.verdict === "sign-off"
        ? "signed off" : "declined"} a change to ${ch === undefined ? "a"
        : catOf(ch.category).en} category setting.` +
        (a.verdict === "decline" ? GIVEN : ""));
    }
    case "fa-cat-withdraw": {
      const ch = w.changes.find((x) => x.id === a.id);
      return make("assets.category-change-withdrawn", "pay",
        cat(ch?.category ?? "computer"), `${who} took back a category ` +
        "change before it was decided.");
    }
  }
}

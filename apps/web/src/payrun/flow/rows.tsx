import { whyNotUndo } from "./chain";
import type { ChainRow } from "./ChainList";
import { itemHref } from "../../item/href";
import { issued } from "./model";
import type { RunFlowApi } from "./useRunFlow";
import b from "../../ui/button.module.css";
import p from "../PayRun.module.css";

/** True when the signed-in person may take the Finance check back. */
export function mayUndoCheck(api: RunFlowApi): boolean {
  const { v } = api;
  const c = v.check;
  if (c === null || v.chain !== "hr-finance-gm") return false;
  if (c.by !== v.me || v.seat !== "finance") return false;
  if (c.verdict === "sent-back") return !issued(v.flow);
  return whyNotUndo(v.signs, 1, v.me, issued(v.flow)) === null;
}

/**
 * The Finance step as one row of the chain: who checked, when, or who
 * it waits for. `withActions` adds Undo (the checker, until the next
 * step acts) and "Send again" (HR, after Finance sent the run back).
 */
export function financeRow(api: RunFlowApi, withActions: boolean)
  : ChainRow | null {
  const { v, say, who, role, when, act } = api;
  if (v.chain !== "hr-finance-gm") return null;
  const c = v.check;
  const common = { key: "finance", who: c === null ? who(v.holder)
    : who(c.by), role: c === null ? role(v.holder) : role(c.by),
  item: { href: itemHref("run-step", "finance"),
    label: say("link.item") } };
  if (c === null) {
    return { ...common, label: say("row.waitFinance"),
      when: say("row.notYet"), state: "now" };
  }
  if (c.verdict === "sent-back") {
    return { ...common, label: say("row.sentBack"), when: when(c.on),
      state: "bad", extra: (
        <>
          <p className={p.chainWhen}>{c.reason}</p>
          {withActions && v.seat === "hr" && (
            <button type="button" className={`${b.btn} ${b.quiet} ${p.act}`}
              onClick={() => act({ type: "rf-resubmit", run: v.run,
                by: v.me, on: api.stamp() })}>{say("act.resend")}</button>
          )}
          {withActions && mayUndoCheck(api) && undoButton(api)}
        </>) };
  }
  return { ...common, label: say("row.checked"), when: when(c.on),
    state: "done", extra: withActions && mayUndoCheck(api)
      ? undoButton(api) : undefined };
}

function undoButton(api: RunFlowApi) {
  const { v, say, act } = api;
  return (
    <button type="button" className={`${b.btn} ${b.quiet} ${p.act}`}
      onClick={() => act({ type: "rf-check-undo", run: v.run,
        maker: v.maker, seed: v.holder, by: v.me })}>
      {say("act.undoCheck")}</button>
  );
}

/** All the steps of the run: prepared, Finance, the final sign-off. */
export function runRows(api: RunFlowApi): ChainRow[] {
  const { v, say, who, role, when } = api;
  const prepared = v.signs[0];
  const final = v.signs[v.signs.length - 1] ?? null;
  const rows: ChainRow[] = [{ key: "prepared", label: say("row.prepared"),
    who: who(v.maker), role: role(v.maker), when: prepared === null ||
      prepared === undefined ? "" : when(prepared.on), state: "done",
    item: { href: itemHref("run-step", "prepared"),
      label: say("link.item") } }];
  const f = financeRow(api, true);
  if (f !== null) rows.push(f);
  rows.push({ key: "final", label: final !== null
    ? say("row.signed") : say("row.waitFinal"), who: who(v.checker),
  role: role(v.checker), when: final !== null ? when(final.on)
    : say("row.notYet"), state: final !== null ? "done"
    : v.financeWaiting ? "later" : "now",
  item: { href: itemHref("run-step", "final"), label: say("link.item") } });
  return rows;
}

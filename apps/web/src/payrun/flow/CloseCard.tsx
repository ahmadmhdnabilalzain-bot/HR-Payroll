import { Card, SectionHeader } from "../../ui/kit";
import b from "../../ui/button.module.css";
import { useToast } from "../../ui/Toast";
import { closeCtx, closeWhy } from "./close";
import type { FlowWhy } from "./model";
import { useRunFlow } from "./useRunFlow";
import type { WordKey } from "./words";
import k from "./flow.module.css";
import s from "../PayRun.module.css";

const WHY: Partial<Record<FlowWhy, WordKey>> = {
  "closer-issued": "why.closerIssued", "not-ledger-paid": "why.notLedger",
  "not-reconciled": "why.notRecon", "rejected-open": "why.rejectedOpen",
  "no-result": "why.noResult" };

/**
 * Closing the run: the Finance seat or the General Manager, never the
 * person who issued the file. It reads no one's pay, so the Finance seat
 * has it on its own page (`#/pay-run/check`) as well as on the Pay step.
 */
export function CloseCard() {
  const api = useRunFlow();
  const { v, say, state, act } = api;
  const toast = useToast();
  const f = v.flow;
  if (f.result === null || (v.seat !== "finance" && v.seat !== "gm")) {
    return null;
  }
  const why = closeWhy(state, v.me);
  return (
    <Card variant="flat" as="section" labelledBy="close-title"
      className={k.card}>
      <SectionHeader level={3} id="close-title" title={say("act.close")} />
      {f.close !== null ? <p role="status">{say("life.closedBy", {
        name: api.who(f.close.by), when: api.when(f.close.on) })}</p> : (
        <div className={s.lifeForm}>
          <button type="button" className={`${b.btn} ${b.primary}`}
            disabled={why !== null} onClick={() => {
              act({ type: "rf-close", ...closeCtx(state, v.me),
                on: api.stamp() });
              toast.show(say("toast.closed"));
            }}>{say("act.close")}</button>
          {why !== null && WHY[why] !== undefined && (
            <p role="status">{say(WHY[why])}</p>)}
        </div>
      )}
    </Card>
  );
}

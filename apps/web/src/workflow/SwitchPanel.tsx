import b from "../ui/button.module.css";
import { Card, SectionHeader, StatusChip } from "../ui/kit";
import { useToast } from "../ui/Toast";
import type { WfKey } from "./words";
import { useWorkflow } from "./useWorkflow";
import w from "./workflow.module.css";

/**
 * The custom switch of one type: off by default (the fixed chain),
 * on only once a route is saved. Each switch is a logged, audited
 * action; a request already sent keeps the route it was sent under.
 */
export function SwitchPanel(p: { type: string; dirty: boolean }) {
  const o = useWorkflow();
  const { say } = o;
  const toast = useToast();
  const def = o.state.wfChains[p.type];
  const on = def?.on === true;
  const flip = (next: boolean): void => {
    o.act({ type: "wf-switch", requestType: p.type, on: next, by: o.me,
      day: o.today, role: o.state.role });
    toast.show(say(next ? "sw.doneOn" : "sw.doneOff"));
  };
  return (
    <Card as="section" labelledBy="wf-switch" pad="md" className={w.block}>
      <SectionHeader level={2} id="wf-switch" title={say("sw.title")} />
      <p>
        <StatusChip tone={on ? "positive" : "neutral"}>
          {say(on ? "sw.on" : "sw.off")}</StatusChip>
      </p>
      <p className={w.quiet}>{say("sw.frozen")}</p>
      {def === undefined || def.steps.length === 0
        ? <p className={w.quiet}>{say("sw.needSave")}</p> : (
          <div className={w.actions}>
            <button type="button" className={`${b.btn} ${on ? b.secondary
              : b.primary}`} onClick={() => flip(!on)}>
              {say(on ? "sw.turnOff" : "sw.turnOn")}</button>
          </div>)}
      {p.dirty && def !== undefined && (
        <p className={w.quiet} role="status">{say("sw.dirty")}</p>)}
    </Card>
  );
}

/** Every build, edit and switch of this type's route, newest first. */
export function RouteLog(p: { type: string }) {
  const o = useWorkflow();
  const rows = o.state.wfLog.filter((x) => x.type === p.type).reverse();
  if (rows.length === 0) return null;
  return (
    <Card as="section" labelledBy="wf-log" pad="md" informational
      className={w.block}>
      <SectionHeader level={2} id="wf-log" title={o.say("log.title")} />
      <ul className={w.rule}>
        {rows.map((x) => (
          <li key={x.seq}>{o.say(`log.${x.kind}` as WfKey, {
            name: o.words.person(x.by), v: x.version,
            date: o.day(x.on) })}</li>))}
      </ul>
    </Card>
  );
}

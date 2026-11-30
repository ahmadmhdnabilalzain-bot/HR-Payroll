import type { AskMark } from "../demo/asks-state";
import type { ChainStep } from "../demo/data/signing-types";
import a from "../asks/asks.module.css";
import { skipText, whoText } from "./describe";
import type { RouteStep, WfRoute } from "./types";
import { useWorkflow } from "./useWorkflow";
import type { Say } from "./words";

type State = "done" | "now" | "todo" | "stop" | "skip";

function lineOf(st: State, s: RouteStep, m: AskMark | undefined,
  stop: AskMark | null, say: Say, day: (iso: string) => string): string {
  if (st === "done") return say("rt.signed", { date: day(m!.on) });
  if (st === "stop") {
    return say(stop!.verdict === "returned" ? "rt.returned" : "rt.declined",
      { date: day(stop!.on) }) + (stop!.comment === null ? ""
      : `: ${stop!.comment}`);
  }
  if (st === "now") return say("rt.now");
  return s.skipped !== null ? "" : say("rt.next");
}

/**
 * A request's custom route on its record page: every step the builder
 * held, in order, with who signs off, which steps run together, each
 * skipped step with the reason recorded when it was sent, who it
 * escalates to (and whether that is due now), and who is told.
 */
export function RouteSteps(p: { route: WfRoute; signed: AskMark[];
  waiting: ChainStep[]; stopped: AskMark | null }) {
  const o = useWorkflow();
  const { say, words } = o;
  return (
    <>
      <p className={a.muted}>{say("rt.title", { v: p.route.version })}</p>
      <ol className={a.steps} aria-label={say("rt.title",
        { v: p.route.version })}>
        {p.route.steps.map((s) => {
          const m = p.signed.find((x) => x.order === s.order && s.order > 0);
          const stop = p.stopped?.order === s.order && s.order > 0
            ? p.stopped : null;
          const st: State = s.skipped !== null ? "skip" : m !== undefined
            ? "done" : stop !== null ? "stop" : p.waiting.some((c) =>
              c.order === s.order) ? "now" : "todo";
          const esc = p.waiting.find((c) => c.order === s.order &&
            c.standIn !== null);
          return (
            <li key={s.key} className={a.step} data-state={st === "skip"
              ? "todo" : st}>
              <span className={a.mark} aria-hidden="true">{s.index}</span>
              <span className={a.stepBody}>
                <span className={a.stepName}>{s.name === ""
                  ? whoText(s.who, words) : s.name}</span>
                <span className={a.muted}>{whoText(s.who, words)}</span>
                {s.group > 0 && p.route.steps.some((x) => x !== s &&
                  x.group === s.group && x.index < s.index) && (
                  <span className={a.muted}>{say("rt.together")}</span>)}
                {s.skipped !== null && (
                  <span>{say("rt.skipped", {
                    reason: skipText(s.skipped, words) })}</span>)}
                {s.escalate !== null && s.escalate.toName !== "" && (
                  <span className={a.muted}>{say("prev.esc", {
                    name: s.escalate.toName, days: s.escalate.days })}</span>)}
                {esc !== undefined && (
                  <span>{say("rt.escNow", { name: esc.name })}</span>)}
                {s.notify.length > 0 && (
                  <span className={a.muted}>{say("prev.notify", {
                    names: s.notify.map((x) => x.name).join(", ") })}</span>)}
                <span>{lineOf(st, s, m, stop, say, o.day)}</span>
              </span>
            </li>);
        })}
      </ol>
    </>
  );
}

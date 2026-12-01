import { PerfGate } from "../switches/Gate";
import { useDemo } from "../../demo/state";
import { personFor } from "../../demo/time-off";
import type { ViewProps } from "../../kernel/ui";
import { Ask } from "./Ask";
import { Concerns } from "./Concerns";
import { Feed } from "./Feed";
import { Give } from "./Give";
import { Report } from "./Report";
import { Outside } from "../../shell/Outside";
import type { Role } from "../../demo/state";

/** The seats the feature lists in its areas (module.ts). The shell's
 * route guard skips a bare section front, so this view checks it too. */
const SEATS: readonly Role[] = ["hr", "gm", "manager", "employee"];

/**
 * The section `perf-feedback`: every screen sits behind the feature's
 * switch, so a typed or bookmarked link shows "not on" while it is off.
 *   #/perf-feedback                    your feed
 *   #/perf-feedback/person/<id>        a person's feed
 *   #/perf-feedback/give               give feedback
 *   #/perf-feedback/reply/<requestId>  reply to a request
 *   #/perf-feedback/ask                ask colleagues for feedback
 *   #/perf-feedback/report/<kind>/<id> report a concern
 *   #/perf-feedback/concerns           HR's concerns
 */
export function FeedbackView(p: ViewProps) {
  return <PerfGate id="feedback"><Screen rest={p.rest} /></PerfGate>;
}

function Screen(p: { rest: string[] }) {
  const { data, state } = useDemo();
  if (!SEATS.includes(state.role)) return <Outside />;
  const me = state.meId ?? personFor(data, state.role);
  const [screen, arg = "", extra = ""] = p.rest;
  switch (screen) {
    case "give": return <Give replyTo={null} />;
    case "reply": return <Give replyTo={Number(arg)} />;
    case "ask": return <Ask />;
    case "report": return <Report kind={arg} id={extra} />;
    case "concerns": return <Concerns />;
    case "person": return <Feed personId={arg === "" ? me : arg} />;
    default: return <Feed personId={me} />;
  }
}

import { grantsOpen, type GrantId } from "../nav/seats";
import { useDemo } from "../demo/state";
import { hrefOf } from "../demo/route";
import { Outside } from "../shell/Outside";
import b from "../ui/button.module.css";
import tpl from "../ui/templates/templates.module.css";
import { PageHead } from "../ui/templates";
import type { ViewProps } from "../kernel/ui";
import { Breaches } from "./Breaches";
import { Reports } from "./Reports";
import { Setup } from "./Setup";
import type { GroupBy } from "./report";
import { policyOf } from "./state";
import { useSay } from "./words";
import s from "./exppolicy.module.css";

/** HR and the General manager, and a finance seat whose grant lists the
 * area (nav/seats.ts); the IT manager sees no pay and is outside. */
const mayPay = (st: { role: string; seatGrants: readonly GrantId[] },
  area: string): boolean => st.role === "hr" || st.role === "gm" ||
  grantsOpen(st.seatGrants, area);

/** `#/exppolicy/...`: setup, breaches, reports, and "mine". */
export function ExpView(p: ViewProps) {
  const { state } = useDemo();
  const [page, sub] = p.rest;
  if (state.role === "it") return <Outside />;
  if (page === "mine") {
    if (state.role !== "employee") return <Outside />;
    return policyOf(state).enabled ? <Breaches mine /> : <Off />;
  }
  if (page === "setup" || page === undefined) {
    return mayPay(state, "exppolicy.setup") ? <Setup /> : <Outside />;
  }
  const area = page === "reports" ? "exppolicy.reports"
    : "exppolicy.breaches";
  if (!mayPay(state, area)) return <Outside />;
  if (!policyOf(state).enabled) return <Off />;
  if (page === "reports") {
    const by: GroupBy = sub === "category" || sub === "centre" ? sub
      : "person";
    return <Reports by={by} />;
  }
  return <Breaches mine={false} />;
}

/** The plain page while the policy is off (the heading stays). */
function Off() {
  const say = useSay();
  const { state } = useDemo();
  return (
    <div className={tpl.page}>
      <PageHead title={say("off.title")} lede={say("off.text")} />
      {(state.role === "hr" || state.role === "gm") && (
        <p><a className={`${b.btn} ${b.secondary}`}
          href={hrefOf("exppolicy", "setup")}>{say("off.open")}</a></p>)}
    </div>
  );
}

import { fils } from "@payroll/engine";
import { hrefOf } from "../demo/route";
import type { ViewProps } from "../kernel/ui";
import { requestHref, requestsNow } from "../people/hiring/model";
import { Outside } from "../shell/Outside";
import { PageHead } from "../ui/templates";
import tp from "../ui/templates/templates.module.css";
import h from "../people/hiring/hiring.module.css";
import b from "../ui/button.module.css";
import { Money } from "../ui/Money";
import { useToast } from "../ui/Toast";
import { HireSettings } from "./Settings";
import { Templates } from "./Templates";
import { chainOfExtras, needsFinance, packageTotal } from "./model";
import { useHirePol } from "./useHirePol";

/** The Finance seat's list: requests waiting for its check of cost. */
function Check() {
  const o = useHirePol();
  const { say, state, data } = o;
  const toast = useToast();
  const rows = requestsNow(data, state).filter((r) =>
    r.status === "with-gm" && needsFinance(chainOfExtras(r.extras)));
  return (
    <div className={tp.page}>
      <PageHead title={say("chk.title")} lede={say("chk.lede")} />
      {rows.length === 0 ? <p className={h.quiet}>{say("chk.none")}</p> : (
        <ul className={h.rows} aria-label={say("chk.title")}>
          {rows.map((r) => {
            const done = o.pol.checks[r.id];
            return (
              <li key={r.id} className={h.row}>
                <span className={h.rowHead}>
                  <a href={requestHref(r.id)}>{r.title}</a>{", "}
                  {r.departmentText}</span>
                <span>{say("chk.people", { n: r.headcount })}{" "}
                  {r.extras !== null && <Money
                    value={fils(BigInt(packageTotal(r.extras.pkg)))}
                    size="sm" />}</span>
                <span className={h.rowEnd}>
                  {done !== undefined
                    ? say("terms.checked", { name: o.who(done.by),
                      date: o.day(done.on) })
                    : o.seat === "finance" && (
                      <button type="button" className={`${b.btn} ${b.primary}`}
                        onClick={() => {
                          o.act({ type: "hp-check", requestId: r.id,
                            by: o.me, on: o.stamp() });
                          toast.show(say("terms.done"));
                        }}>{say("terms.check")}</button>)}
                </span>
              </li>);
          })}
        </ul>
      )}
      <p><a href={hrefOf("hirepol")}>{say("chk.setup")}</a></p>
    </div>
  );
}

function Setup() {
  const o = useHirePol();
  return (
    <div className={tp.page}>
      <PageHead title={o.say("page.title")} lede={o.say("page.lede")} />
      <HireSettings />
      <Templates />
    </div>
  );
}

/** `#/hirepol` (the client's hiring setup) and `#/hirepol/check`. */
export function HirePolView(p: ViewProps) {
  const { state } = useHirePol();
  const staff = state.role === "hr" || state.role === "gm";
  if (p.rest[0] === "check") {
    const fin = state.seatGrants.includes("finance_officer");
    return staff || fin ? <Check /> : <Outside />;
  }
  if (p.rest[0] !== undefined) return <Outside missing />;
  return staff ? <Setup /> : <Outside />;
}

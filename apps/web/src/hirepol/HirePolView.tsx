import { fils } from "@payroll/engine";
import { hrefOf } from "../demo/route";
import type { ViewProps } from "../kernel/ui";
import { requestHref, requestsNow } from "../people/hiring/model";
import { Outside } from "../shell/Outside";
import { Guide, PageHead } from "../ui/templates";
import tp from "../ui/templates/templates.module.css";
import b from "../ui/button.module.css";
import { Card } from "../ui/kit";
import { Money } from "../ui/Money";
import { useToast } from "../ui/Toast";
import { HireSettings } from "./Settings";
import hp from "./hirepol.module.css";
import { Templates } from "./Templates";
import { chainOfExtras, checkOf, needsFinance, packageTotal }
  from "./model";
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
      {rows.length === 0 ? (
        <Guide title={say("chk.gt")} why={say("chk.gw")}
          steps={[say("chk.g1"), say("chk.g2"), say("chk.g3")]}
          way={{ label: say("chk.setup"), href: hrefOf("hirepol") }} />
      ) : (
        <Card as="div" pad="md" container>
          <ul className={hp.rows} aria-label={say("chk.title")}>
            {rows.map((r) => {
              const done = checkOf(o.pol.checks, r.id, r.rev);
              const fin = o.seat === "finance";
              return (
                <li key={r.id} className={hp.row}>
                  <span className={hp.rowHead}>
                    {fin ? r.title : <a href={requestHref(r.id)}>{r.title}</a>}
                    {", "}{r.departmentText}</span>
                  <span>{say("chk.people", { n: r.headcount })}{" "}
                    {r.extras !== null && <Money
                      value={fils(BigInt(packageTotal(r.extras.pkg)))}
                      size="sm" />}</span>
                  <span className={hp.rowEnd}>
                    {done !== undefined
                      ? say("terms.checked", { name: o.who(done.by),
                        date: o.day(done.on) })
                      : fin && (
                        <button type="button"
                          className={`${b.btn} ${b.primary}`}
                          onClick={() => {
                            o.act({ type: "hp-check", requestId: r.id,
                              rev: r.rev, by: o.me, on: o.stamp() });
                            toast.show(say("terms.done"));
                          }}>{say("terms.check")}</button>)}
                    {done !== undefined && done.by === o.me && (
                      <button type="button" className={`${b.btn} ${b.quiet}`}
                        onClick={() => {
                          o.act({ type: "hp-check-undo", requestId: r.id,
                            by: o.me });
                          toast.show(say("terms.undone"));
                        }}>{say("terms.undo")}</button>)}
                  </span>
                </li>);
            })}
          </ul>
        </Card>
      )}
      {rows.length > 0 && (
        <p><a href={hrefOf("hirepol")}>{say("chk.setup")}</a></p>)}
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

import { hrefOf } from "../demo/route";
import { Outside } from "../shell/Outside";
import b from "../ui/button.module.css";
import { Amt, Page, Status } from "./bits";
import { stateOf, waitingSeat } from "./model";
import { LoanPolicyPanel } from "./Policy";
import { useLoan } from "./useLoan";
import { waitingFor } from "./work";
import s from "../otherpay/otherpay.module.css";

/**
 * Loan requests: the viewer's own, or every request for HR, the General
 * Manager and the Finance seat, with the company's limits beneath. The
 * IT manager and the chairman's board are turned away.
 */
export function LoanList() {
  const o = useLoan();
  const { say, state, me, work } = o;
  if (!o.ask && !work) return <Outside />;
  const all = [...state.loanAsk.items].reverse();
  const items = work ? all : all.filter((x) => x.employeeId === me);
  const mine = new Set(waitingFor(state, me).map((x) => x.id));
  return (
    <Page title={say("page.title")}>
      <p className={s.honest}>{say("page.lede")}</p>
      {o.ask && <p><a className={`${b.btn} ${b.primary}`}
        href={hrefOf("loanask", "new")}>{say("page.ask")}</a></p>}
      <h2 className={s.h2}>{say(work ? "list.all" : "list.mine")}</h2>
      {items.length === 0 ? <p className={s.muted}>{say("page.none")}</p> : (
        <ul className={s.rows} aria-label={say("page.title")}>
          {items.map((x) => {
            const st = stateOf(x);
            const seat = waitingSeat(x);
            return (
              <li key={x.id} className={s.row}>
                <span className={s.rowMain}>
                  <a href={hrefOf("loanask", x.id)}>{x.id}</a>
                  <span>{o.person(x.employeeId)}</span>
                  <span className={s.muted}>{say("page.monthsText",
                    { n: x.months })}</span>
                  {st === "waiting" && seat !== null && (
                    <span className={s.muted}>{say("list.waits",
                      { who: say(`seat.${seat}`) })}{mine.has(x.id)
                      ? ` ${say("list.you")}` : ""}</span>)}
                </span>
                <span className={s.rowSide}>
                  <Amt n={x.amount} /> <Status state={st} say={say} />
                </span>
              </li>);
          })}
        </ul>
      )}
      {work && <LoanPolicyPanel />}
      {work && <p><a href={hrefOf("pay-run", "loans")}>
        {say("page.loans")}</a></p>}
    </Page>
  );
}

import { hrefOf } from "../demo/route";
import { Outside } from "../shell/Outside";
import { Avatar, Card, SectionHeader } from "../ui/kit";
import { Guide } from "../ui/templates";
import b from "../ui/button.module.css";
import { Amt, NotPayroll, Page, Status } from "./bits";
import { AdvPolicyPanel } from "./Policy";
import { stateOf, waitingSeat } from "./model";
import { useAdv } from "./useAdv";
import { waitingFor } from "./work";
import s from "./leaveadv.module.css";

/**
 * Leave salary in advance: the viewer's own requests, or every request
 * for HR, the General Manager and the Finance seat, with the client's
 * limits beneath. The IT manager and the chairman's board are turned
 * away: no one's pay is shown to them.
 */
export function AdvList() {
  const o = useAdv();
  const { say, state, me, work } = o;
  if (!o.ask && !work) return <Outside />;
  const all = [...state.leaveAdv.items].reverse();
  const items = work ? all : all.filter((x) => x.employeeId === me);
  const mine = new Set(waitingFor(state, me).map((x) => x.id));
  return (
    <Page title={say("page.title")} lede={say("page.lede")}
      actions={o.ask ? <a className={`${b.btn} ${b.primary}`}
        href={hrefOf("leaveadv", "new")}>{say("page.ask")}</a> : undefined}>
      <Card as="section" labelledBy="la-list" pad="md">
        <SectionHeader level={2} id="la-list"
          title={say(work ? "list.all" : "list.mine")} />
        {items.length === 0 ? (
          <Guide title={say("g.t")} why={say("g.w")}
            steps={[say("g.1"), say("g.2"), say("g.3")]} />
        ) : (
          <ul className={s.list} aria-label={say("page.title")}>
            {items.map((x) => {
              const st = stateOf(x);
              const seat = waitingSeat(x);
              const name = o.person(x.employeeId);
              return (
                <li key={x.id} className={s.row}>
                  <span className={s.main}>
                    <span className={s.id}>
                      <a href={hrefOf("leaveadv", x.id)}>{x.id}</a>
                    </span>
                    <span className={s.who}>
                      <Avatar id={x.employeeId} name={name} size={32} />
                      <span>{name}</span>
                    </span>
                    <span className={s.muted}>{say("page.datesText",
                      { from: o.day(x.from), to: o.day(x.to) })}</span>
                    {st === "waiting" && seat !== null && (
                      <span className={s.muted}>{say("list.waits",
                        { who: say(`seat.${seat}`) })}{mine.has(x.id)
                        ? ` ${say("list.you")}` : ""}</span>)}
                  </span>
                  <span className={s.side}>
                    <Amt n={x.amount} /> <Status state={st} say={say} />{" "}
                    <NotPayroll say={say} />
                  </span>
                </li>);
            })}
          </ul>
        )}
      </Card>
      {work && <AdvPolicyPanel />}
    </Page>
  );
}

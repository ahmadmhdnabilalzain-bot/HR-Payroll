import { Explainable } from "../components/explain/Explain";
import type { Explanation } from "../components/explain";
import { hrefOf } from "../demo/route";
import { Method, Page, Tabs } from "./Bits";
import { capacityOf } from "./capData";
import type { LoadDay } from "./math/capacity";
import { orderOf, partOf } from "./world";
import type { Mfg } from "./useMfg";
import o from "./mfg-ops.module.css";
import s from "./mfg.module.css";

function cellExplain(st: Mfg, centre: string, d: LoadDay): Explanation {
  const { say } = st;
  const c = (n: number) => ({ kind: "count" as const, n,
    text: say("cap.x.min", { n: st.num(n) }) });
  return { id: `mfg-load:${centre}:${d.date}`, title: say("cap.x.title"),
    subject: `${centre} ${st.day(d.date)}`,
    summary: say(d.capacity === 0 ? "cap.x.closed" : "cap.x.summary",
      { pct: st.pct(d.pct) }),
    result: { label: say("cap.x.load"), value: c(d.load) },
    inputs: [{ label: say("cap.x.cap"), value: c(d.capacity),
      from: say("cap.x.fromCentre") }],
    rules: [{ text: say("cap.x.rule"), status: "convention",
      statusLabel: null, citation: null }],
    steps: [{ text: say("cap.x.s1") }, { text: say("cap.x.s2") }],
    notComputed: [say("cap.x.not")], scope: say("cap.x.scope") };
}

/** `#/mfg/capacity`: load over the next 14 days per work centre, and
 * a simple finite schedule of the steps still to do. */
export function CapacityPage(p: { st: Mfg }) {
  const { st } = p;
  const { say, m } = st;
  const { grid, placed } = capacityOf(m, st.today);
  const name = (id: string): string => {
    const c = m.centres.find((x) => x.id === id);
    return c === undefined ? id : `${c.code} ${st.lang === "ar" &&
      c.nameAr !== "" ? c.nameAr : c.name}`;
  };
  return (
    <Page title={say("cap.title")}>
      <Tabs at="capacity" say={say} />
      <Method say={say} />
      <p className={s.muted}>{say("cap.intro")}</p>
      <h2 className={s.h2}>{say("cap.load.title")}</h2>
      {m.centres.length === 0 && <p className={s.muted}>
        {say("cap.none")}</p>}
      <div className={s.scroll}>
        <table className={s.table}>
          <caption className={s.muted}>{say("cap.load.caption")}</caption>
          <thead><tr><th>{say("cap.c.centre")}</th>
            {grid.centres[0]?.days.map((d) => <th key={d.date}
              scope="col">{st.day(d.date)}</th>)}
            <th>{say("cap.c.beyond")}</th></tr></thead>
          <tbody>
            {grid.centres.map((c) => (
              <tr key={c.id}>
                <th scope="row">{name(c.id)}</th>
                {c.days.map((d) => (
                  <td key={d.date}>
                    <div className={o.cell}>
                      <Explainable explanation={cellExplain(st,
                        name(c.id), d)}>
                        <span>{d.capacity === 0 ? say("cap.off")
                          : st.pct(d.pct)}</span></Explainable>
                      {d.capacity > 0 && d.pct > 10000 && <span
                        className={o.late}>{say("cap.over")}</span>}
                      <span className={o.bar} aria-hidden="true"
                        data-over={d.pct > 10000}>
                        <span style={{ inlineSize: `${Math.min(100,
                          Math.round(d.pct / 100))}%` }} /></span>
                    </div>
                  </td>))}
                <td className={s.num}>{st.num(grid.overload[c.id] ?? 0)}
                </td>
              </tr>))}
          </tbody>
        </table>
      </div>
      <h2 className={s.h2}>{say("cap.sched.title")}</h2>
      <p className={s.muted}>{say("cap.sched.intro")}</p>
      {placed.length === 0 && <p className={s.muted}>
        {say("cap.sched.none")}</p>}
      <div className={s.scroll}>
        {placed.length > 0 && <table className={s.table}>
          <thead><tr><th>{say("cap.c.order")}</th>
            <th>{say("cap.c.part")}</th>
            <th className={s.num}>{say("cap.c.seq")}</th>
            <th>{say("cap.c.centre")}</th>
            <th>{say("cap.c.start")}</th><th>{say("cap.c.end")}</th>
            <th>{say("cap.c.due")}</th></tr></thead>
          <tbody>
            {placed.map((x) => {
              const ord = orderOf(m, x.orderId);
              const part = ord === undefined ? undefined
                : partOf(m, ord.partId);
              return (
                <tr key={`${x.orderId}:${x.seq}`}>
                  <td><a href={hrefOf("mfg", "orders", x.orderId)}>
                    {ord?.number ?? x.orderId}</a></td>
                  <td>{part?.code}</td>
                  <td className={s.num}>{x.seq}</td>
                  <td>{name(x.wcId)}</td>
                  <td>{st.day(x.startDay)}</td>
                  <td>{st.day(x.endDay)}</td>
                  <td>{ord === undefined ? "" : st.day(ord.due)}
                    {x.late && <span className={o.late}>
                      {" "}{say("cap.late")}</span>}</td>
                </tr>);
            })}
          </tbody>
        </table>}
      </div>
    </Page>
  );
}

import type { ReactNode } from "react";
import { hrefOf } from "../demo/route";
import { Amt, Method, Page, Tabs } from "./Bits";
import { OeeTile } from "./OeeTile";
import type { Mfg } from "./useMfg";
import { onHand, stdUnit } from "./world";
import s from "./mfg.module.css";

/** `#/mfg`: orders, plan, shortages, finished goods and OEE. */
export function Overview(p: { st: Mfg }) {
  const { st } = p;
  const { say, m } = st;
  const openOrders = m.orders.filter((o) => o.state === "draft" ||
    o.state === "released" || o.state === "inprogress").length;
  const waiting = m.planned.filter((x) => x.state === "open").length;
  const run = m.runs[m.runs.length - 1];
  const short = run === undefined ? 0 : run.shortages.length;
  const fg = m.parts.filter((x) => x.kind === "finished").reduce((n, x) =>
    n + onHand(m, x.id) * stdUnit(m, x.id), 0);
  const tiles: [string, ReactNode, string[], string][] = [
    [say("ov.parts"), <>{st.num(m.parts.length)}</>, ["parts"],
      say("ov.partsNote")],
    [say("ov.orders"), <>{st.num(openOrders)}</>, ["orders"],
      say("ov.ordersNote")],
    [say("ov.plan"), <>{st.num(waiting)}</>, ["mrp"], say("ov.planNote")],
    [say("ov.short"), <>{st.num(short)}</>, ["mrp"], say("ov.shortNote")],
    [say("ov.fg"), <Amt n={fg} />, ["costing"], say("ov.fgNote")],
  ];
  return (
    <Page title={say("ov.title")}>
      <Tabs at="" say={say} />
      <Method say={say} />
      <p className={s.muted}>{say("ov.intro")}</p>
      <ul className={s.tiles}>
        {tiles.map(([label, n, rest, note]) => (
          <li key={label} className={s.tile}>
            <a href={hrefOf("mfg", ...rest)}>{label}</a>
            <span className={s.tileNum}>{n}</span>
            <span className={s.muted}>{note}</span>
          </li>))}
      </ul>
      <OeeTile st={st} />
      <h2 className={s.h2}>{say("ov.steps")}</h2>
      <ol className={s.checks}>
        {(["ov.s1", "ov.s2", "ov.s3", "ov.s4", "ov.s5", "ov.s6"] as const)
          .map((k) => <li key={k}>{say(k)}</li>)}
      </ol>
      <p className={s.honest}>{say("ov.honest")}</p>
    </Page>
  );
}

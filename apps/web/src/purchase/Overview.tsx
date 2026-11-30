import type { ReactNode } from "react";
import { hrefOf } from "../demo/route";
import { Amt, Page, Tabs } from "./Bits";
import { ctxOf } from "./report-ctx";
import { overviewFigures, type OverviewFigures } from "./report-overview";
import type { Pur } from "./usePur";
import { centreHeads, waitingFor } from "./work";
import type { WordKey } from "./words";
import s from "../payables/payables.module.css";

const STEPS: WordKey[] = ["ov.s1", "ov.s2", "ov.s3", "ov.s4", "ov.s5",
  "ov.s6"];

/** `#/purchase`: what waits, what is open, and how an entry travels. */
export function Overview(p: { pur: Pur }) {
  const { pur } = p;
  const { say } = pur;
  let f: OverviewFigures | null = null;
  try {
    f = overviewFigures(ctxOf(pur), waitingFor(pur.state, pur.me,
      pur.today, centreHeads(pur.data)));
  } catch {
    f = null;
  }
  if (f === null) {
    return <Page title={say("ov.title")}><Tabs at="" say={say} />
      <p className={s.error} role="alert">{say("rep.error")}</p></Page>;
  }
  const tiles: [WordKey, ReactNode, string[], WordKey][] = [
    ["ov.reqs", f.reqsWaiting, ["requisitions"], "ov.reqsNote"],
    ["ov.orders", f.ordersWaiting, ["orders"], "ov.ordersNote"],
    ["ov.receive", f.toReceive, ["receipts"], "ov.receiveNote"],
    ["ov.match", f.toMatch, ["bills"], "ov.matchNote"],
    ["ov.open", <Amt key="open" n={f.openTotal} />, ["commitments"],
      "ov.openNote"],
    ["ov.overdue", f.overdue, ["commitments"], "ov.overdueNote"],
  ];
  const empty = pur.p.orders.length === 0 &&
    pur.p.requisitions.length === 0;
  return (
    <Page title={say("ov.title")}>
      <Tabs at="" say={say} />
      <p className={s.muted}>{say("ov.intro")}</p>
      {empty && <p className={s.note}>{say("ov.empty")}</p>}
      <ul className={s.tiles}>
        {tiles.map(([label, n, rest, note]) => (
          <li key={label} className={s.tile}>
            <a href={hrefOf("purchase", ...rest)}>{say(label)}</a>
            <span className={s.tileNum}>{n}</span>
            <span className={s.muted}>{say(note)}</span>
          </li>))}
      </ul>
      <h2 className={s.h2}>{say("ov.steps")}</h2>
      <ol className={s.checks}>
        {STEPS.map((k) => <li key={k}>{say(k)}</li>)}
      </ol>
      <p className={s.honest}>{say("ov.honest")}</p>
    </Page>
  );
}

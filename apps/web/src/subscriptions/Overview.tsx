import type { ReactNode } from "react";
import { Explainable } from "../components/explain/Explain";
import { hrefOf } from "../demo/route";
import { Amt, Page, Tabs } from "./Bits";
import { tileExplain, type TileKind } from "./explain";
import type { Subs } from "./useSubs";
import { nextPeriod, remindDays, reminderOpen } from "./world";
import s from "./subscriptions.module.css";

/** "1.2%" from basis points, one decimal; a dash with nothing to count. */
export const churnText = (bp: number | null): string => bp === null ? "-"
  : `${(Math.round(bp / 10) / 10).toFixed(1)}%`;

/** `#/subscriptions`: recurring revenue, churn and what is due. */
export function Overview(p: { subs: Subs }) {
  const { subs } = p;
  const { say, tiles, today, p: st } = subs;
  const month = today.slice(0, 7);
  const due = st.contracts.filter((c) => {
    const n = c.state === "active" ? nextPeriod(c) : null;
    return n !== null && n.from.slice(0, 7) <= month;
  });
  const renewing = st.contracts.filter((c) =>
    reminderOpen(c, today, remindDays(c)));
  const open = (k: TileKind) => tileExplain(k, st, tiles, today, say);
  const tile = (k: TileKind, label: string, to: string[], note: string,
    value: ReactNode) => (
    <li key={k} className={s.tile}>
      <a href={hrefOf("subscriptions", ...to)}>{label}</a>
      <Explainable explanation={open(k)}>
        <span className={s.tileNum}>{value}</span></Explainable>
      <span className={s.muted}>{note}</span>
    </li>);
  return (
    <Page title={say("ov.title")}>
      <Tabs at="" say={say} />
      <p className={s.muted}>{say("ov.intro")}</p>
      <ul className={s.tiles}>
        {tile("mrr", say("ov.mrr"), ["contracts"], say("ov.mrrNote"),
          <Amt n={tiles.mrr} />)}
        {tile("arr", say("ov.arr"), ["contracts"], say("ov.arrNote"),
          <Amt n={tiles.arr} />)}
        {tile("live", say("ov.live"), ["contracts"], say("ov.liveNote"),
          tiles.live)}
        {tile("paused", say("ov.paused"), ["contracts"],
          say("ov.pausedNote"), tiles.paused)}
        {tile("churn", say("ov.churn"), ["renewals"], say("ov.churnNote", {
          lost: tiles.lostInYear, start: tiles.atStart }),
        churnText(tiles.churn))}
      </ul>
      <h2 className={s.h2}>{say("ov.dueTitle")}</h2>
      {due.length === 0 && <p className={s.muted}>{say("ov.dueNone")}</p>}
      <ul className={s.rows}>
        {due.map((c) => (
          <li key={c.id} className={s.row}>
            <div className={s.rowMain}>
              <a href={hrefOf("subscriptions", "contracts", c.id)}>
                <strong>{c.ref}</strong></a>
              <span>{c.party.name}</span>
              <span className={s.muted}>{say("ov.dueOn", {
                day: subs.day(nextPeriod(c)?.from ?? "") })}</span>
            </div>
            <div className={s.rowSide}><Amt n={nextPeriod(c)?.net ?? 0} />
            </div>
          </li>))}
      </ul>
      {due.length > 0 && <p><a href={hrefOf("subscriptions", "billing")}>
        {say("ov.toBilling")}</a></p>}
      <h2 className={s.h2}>{say("ov.renewTitle")}</h2>
      <p className={s.muted}>{renewing.length === 0 ? say("ov.renewNone")
        : say("ov.renewSome", { n: renewing.length })}{" "}
        <a href={hrefOf("subscriptions", "renewals")}>
          {say("ov.toRenewals")}</a></p>
      <p className={s.honest}>{say("ov.honest")}</p>
    </Page>
  );
}

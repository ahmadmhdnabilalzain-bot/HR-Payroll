import { useState } from "react";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { Card, SectionHeader, StatTile, StatusChip, type KitTone }
  from "../ui/kit";
import b from "../ui/button.module.css";
import { Guide, PageHead } from "../ui/templates";
import { useToast } from "../ui/Toast";
import { Facts } from "./Facts";
import { useItemLabel } from "./ItemBody";
import { openCount, type Status as Win } from "./model";
import { ShareSheet } from "./ShareSheet";
import { Tabs } from "./Tabs";
import { TimeSheet } from "./TimeSheet";
import { useWork } from "./useWork";
import s from "./accountant.module.css";

const TONE: Record<Win, KitTone> = { none: "neutral", upcoming: "attention",
  active: "positive", ended: "attention", revoked: "attention" };

/** `#/accountant`: the finance officer's page for the workspace. */
export function Finance() {
  const { state, dispatch } = useDemo();
  const w = useWork();
  const toast = useToast();
  const label = useItemLabel();
  const [sheet, setSheet] = useState<"give" | "extend" | "share" | null>(
    null);
  const say = w.say;
  const g = w.grant;
  const live = w.status === "active" || w.status === "upcoming";
  const word = say(`st.${w.status}`, { date: g === null ? ""
    : w.date(g.fromIso) });
  const shares = state.acctShares;
  const open = shares.filter((x) => x.withdrawn === null).reduce((n, x) =>
    n + openCount(state.acctComments, state.acctResolved, x.id), 0);
  const btn = (t: "primary" | "secondary" | "quiet") =>
    `${b.btn} ${b[t]} ${s.tap}`;
  const actions = g === null ? (
    <button type="button" className={btn("primary")} disabled={!w.manage}
      onClick={() => setSheet("give")}>{say("give")}</button>
  ) : (
    <>
      <button type="button" className={btn("primary")} disabled={!w.manage}
        onClick={() => setSheet("share")}>{say("share")}</button>
      <a className={btn("secondary")} href={hrefOf("accountant", "room")}>
        {say("openRoom")}</a>
      <button type="button" className={btn("secondary")}
        disabled={!w.manage || w.status === "revoked"}
        onClick={() => setSheet("extend")}>{say("extend")}</button>
      {live ? (
        <button type="button" className={btn("secondary")}
          disabled={!w.manage} onClick={() => {
            dispatch({ type: "acct-revoke", stamp: w.stamp() });
            toast.show(say("g.revoked"),
              () => dispatch({ type: "acct-reinstate" }));
          }}>{say("revoke")}</button>
      ) : w.status === "revoked" && (
        <button type="button" className={btn("quiet")} disabled={!w.manage}
          onClick={() => dispatch({ type: "acct-reinstate" })}>
          {say("undoRevoke")}</button>
      )}
    </>
  );
  return (
    <div className={s.page}>
      <PageHead title={say("title")}
        lede={`${say("lede")} ${w.manage ? "" : say("ledeRead")}`.trim()}
        actions={actions} />
      <div className={s.stats}>
        <StatTile flat label={say("status")} value={
          <StatusChip tone={TONE[w.status]}>{word}</StatusChip>} />
        <StatTile flat label={say("ends")} value={g === null
          ? say("notSet") : w.date(g.toIso)} />
        <StatTile flat label={say("sharedCount")} value={shares.filter((x) =>
          x.withdrawn === null).length} />
        <StatTile flat label={say("openCount")} value={open} />
      </div>
      <Tabs tabs={[{ id: "shared", label: say("tab.shared"), render: () =>
          <Card pad="md" container>
            {shares.length === 0 ? (
              <Guide title={say("sh.empty")} why={say("sh.emptyWhy")}
                steps={[say("sh.emptyS1"), say("sh.emptyS2"),
                  say("sh.emptyS3")]} />) : (
                <ul className={s.list} aria-label={say("tab.shared")}>
                  {shares.map((x) => (
                    <li key={x.id} className={s.item}>
                      <span className={s.itemMain}>
                        <a className={s.link} href={hrefOf("accountant",
                          "item", x.id)}>{label(x)}</a>
                        <span className={s.note}>{say(`k.${x.kind}`)}.{" "}
                          {say("sh.by", { name: w.who(x.stamp.by),
                            date: w.day(x.stamp.on) })}{x.note === "" ? ""
                            : `. ${x.note}`}</span>
                      </span>
                      <span className={s.acts}>
                        <span className={s.count}>{x.withdrawn !== null
                          ? say("sh.withdrawn") : say("c.count", { n:
                            openCount(state.acctComments, state.acctResolved,
                              x.id) })}</span>
                        {x.withdrawn === null && (
                          <button type="button" className={btn("quiet")}
                            disabled={!w.manage} onClick={() => dispatch({
                              type: "acct-withdraw", id: x.id,
                              stamp: w.stamp() })}>{say("sh.takeBack")}
                          </button>)}
                      </span>
                    </li>))}
                </ul>)}
          </Card> },
        { id: "time", label: say("tab.time"), render: () => g === null
          ? (
            <Card pad="md" container>
              <Guide title={say("tb.empty")} why={say("tb.emptyWhy")}
                steps={[say("tb.emptyS1"), say("tb.emptyS2"),
                  say("tb.emptyS3")]} />
            </Card>) : (
            <Card pad="md" container>
              <Facts items={[{ label: say("tb.person"),
                value: `${g.name}, ${g.firm}` },
              { label: say("f.email"), value: g.email },
              { label: say("tb.window"), value: say("tb.windowText",
                { from: w.date(g.fromIso), to: w.date(g.toIso) }) },
              { label: say("tb.givenBy"), value: `${w.who(g.stamp.by)}, ${
                w.roleWord(g.stamp.role)}, ${w.day(g.stamp.on)}` }]} />
              <SectionHeader level={2} title={say("tb.changes")} />
              <ul className={s.list}>
                {state.acctChanges.map((c) => (
                  <li key={c.id} className={s.item}>
                    {say("ch.line", { what: say(`ch.${c.what}`, { date:
                      c.toIso === null ? "" : w.date(c.toIso) }),
                    by: w.who(c.stamp.by), role: w.roleWord(c.stamp.role),
                    on: w.day(c.stamp.on) })}
                  </li>))}
              </ul>
            </Card>) },
        { id: "log", label: say("tab.log"), render: () => (
          <Card pad="md" container>
            {state.acctViews.length === 0
              ? (
                <Guide title={say("lg.empty")} why={say("lg.emptyWhy")}
                  steps={[say("lg.emptyS1"), say("lg.emptyS2"),
                    say("lg.emptyS3")]} />) : (
                <ul className={s.list} aria-label={say("tab.log")}>
                  {[...state.acctViews].reverse().map((x) => (
                    <li key={x.id} className={s.item}>
                      <span className={s.itemMain}>
                        <span>{label(state.acctShares.find((h) =>
                          h.id === x.shareId) ?? { kind: "report",
                          ref: "" })}</span>
                        <span className={s.note}>{say("lg.by",
                          { by: w.who(x.by) })}</span>
                      </span>
                      <span className={s.count}>{say("lg.line",
                        { n: x.n, on: w.day(x.on) })}</span>
                    </li>))}
                </ul>)}
          </Card>) }]} />
      {(sheet === "give" || sheet === "extend") && (
        <TimeSheet mode={sheet} onClose={() => setSheet(null)} />)}
      {sheet === "share" && <ShareSheet onClose={() => setSheet(null)} />}
    </div>
  );
}

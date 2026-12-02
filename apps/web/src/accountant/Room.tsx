import { useState } from "react";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { Card } from "../ui/kit";
import b from "../ui/button.module.css";
import { PageHead } from "../ui/templates";
import { ItemBody, useItemLabel } from "./ItemBody";
import { openCount, visibleShares, type Share } from "./model";
import { Thread } from "./Thread";
import { useWork } from "./useWork";
import s from "./accountant.module.css";

/**
 * The accountant's view, as a preview: the demo has no accountant
 * sign-in, so a person acting as the accountant opens it. After the end
 * date, or once a person has ended access, it says so and shows nothing
 * at all. Read only, with comments; each item opened is logged.
 */
export function Room() {
  const { state, dispatch } = useDemo();
  const w = useWork();
  const label = useItemLabel();
  const [at, setAt] = useState<string | null>(null);
  const say = w.say;
  const g = w.grant;
  const back = { label: say("back"), href: hrefOf("accountant") };
  if (g === null || w.status !== "active") {
    return (
      <div className={s.page}>
        <PageHead title={say("r.title")} back={back} />
        <Card pad="md" container>
          <p role="status"><strong>{w.status === "none" ? say("r.none")
            : w.status === "upcoming" ? say("r.upcoming")
              : say("r.ended")}</strong></p>
          <p className={s.note}>{say("r.sees")}</p>
          {w.manage && (
            <a className={`${b.btn} ${b.primary} ${s.tap}`}
              href={hrefOf("accountant")}>{say("r.openSetup")}</a>)}
        </Card>
      </div>
    );
  }
  const list = visibleShares(state.acctShares, w.status);
  const open = (x: Share): void => {
    dispatch({ type: "acct-view", shareId: x.id, by: g.name,
      on: w.date(w.today) });
    setAt(x.id);
  };
  const cur = list.find((x) => x.id === at);
  return (
    <div className={s.page}>
      <PageHead title={say("r.title")} back={back} lede={say("r.lede", {
        name: g.name, firm: g.firm, date: w.date(g.toIso) })} />
      {cur === undefined ? (
        <Card pad="md" container>
          <p className={s.note}>{list.length === 0 ? say("r.nothing")
            : say("r.choose")}</p>
          <ul className={s.list} aria-label={say("tab.shared")}>
            {list.map((x) => (
              <li key={x.id} className={s.item}>
                <span className={s.itemMain}>
                  <button type="button" className={s.link}
                    onClick={() => open(x)}>{label(x)}</button>
                  <span className={s.note}>{say(`k.${x.kind}`)}. {x.note}
                  </span>
                </span>
                <span className={s.count}>{say("c.count", { n: openCount(
                  state.acctComments, state.acctResolved, x.id) })}</span>
              </li>))}
          </ul>
        </Card>
      ) : (
        <>
          <button type="button" className={`${b.btn} ${b.secondary} ${
            s.tap}`} onClick={() => setAt(null)}>{say("r.close")}</button>
          <p className={s.note}>{say("c.readOnly")}</p>
          <ItemBody share={cur} />
          <Thread shareId={cur.id} side="accountant" />
        </>
      )}
    </div>
  );
}

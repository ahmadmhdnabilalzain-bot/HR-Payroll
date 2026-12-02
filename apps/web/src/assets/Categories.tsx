import { useState } from "react";
import b from "../ui/button.module.css";
import { useToast } from "../ui/Toast";
import { accountLabel } from "./JournalTable";
import { Block, Method, Page, Status, Tabs } from "./Bits";
import { maySign, mayWork } from "./access";
import { CATEGORIES, catName, type CatId } from "./model";
import { whyNotChange } from "./rules";
import type { Assets } from "./useAssets";
import { pendingChange, settingOf } from "./world";
import { Empty } from "../ui/templates";
import { Card } from "../ui/kit";
import s from "./assets.module.css";

/** `#/assets/categories`: life and residual by category; a change is
 * asked by one person and signed off by another. */
export function Categories(p: { a: Assets }) {
  const { a } = p;
  const { say, w, state } = a;
  const toast = useToast();
  const [cat, setCat] = useState<CatId>("computer");
  const now = settingOf(w, cat);
  const [life, setLife] = useState(String(now.life));
  const [pct, setPct] = useState(String(now.residualPct));
  const [reason, setReason] = useState("");
  const [err, setErr] = useState("");
  const pick = (c: CatId): void => {
    const x = settingOf(w, c);
    setCat(c);
    setLife(String(x.life));
    setPct(String(x.residualPct));
  };
  const ask = (): void => {
    const why = whyNotChange(state, cat, Number(life), Number(pct), reason);
    if (why !== null) { setErr(a.why(why)); return; }
    setErr("");
    a.act({ type: "fa-cat-ask", category: cat, life: Number(life),
      residualPct: Number(pct), reason, by: a.me, on: a.today });
    toast.show(say("cat.asked"));
    setReason("");
  };
  const sign = maySign(a.seat);
  return (
    <Page title={say("cat.title")}>
      <Tabs at="categories" say={say} />
      <p className={s.muted}>{say("cat.intro")}</p>
      <Method say={say} />
      <Card informational pad="md">
        <div className={s.scroll}>
          <table className={s.table}>
            <thead><tr><th>{say("form.category")}</th>
              <th>{say("cat.accounts")}</th>
              <th className={s.num}>{say("form.life")}</th>
              <th className={s.num}>{say("cat.residualPct")}</th>
              <th>{say("cat.state")}</th></tr></thead>
            <tbody>
              {CATEGORIES.map((c) => {
                const x = settingOf(w, c.id);
                const waiting = pendingChange(w, c.id) !== undefined;
                return (
                  <tr key={c.id}>
                    <td>{catName(c.id, a.lang)}</td>
                    <td>{accountLabel(c.cost, a.lang)};{" "}
                      {accountLabel(c.acc, a.lang)}</td>
                    <td className={s.num}>{x.life}</td>
                    <td className={s.num}>{x.residualPct}%</td>
                    <td>{waiting ? say("cat.waiting")
                      : x.life === c.life && x.residualPct === c.residualPct
                        ? say("cat.default") : say("cat.changed")}</td>
                  </tr>);
              })}
            </tbody>
          </table>
        </div>
      </Card>
      <p className={s.muted}>{say("cat.affects")}</p>
      {w.changes.filter((c) => c.state === "waiting").map((c) => (
        <Card key={c.id} container pad="md">
          <div className={s.form}>
            <p className={s.noteText}>{say("cat.waitingNote", {
              cat: catName(c.category, a.lang), life: c.life,
              pct: c.residualPct, who: a.who(c.by) })}
            {" "}{c.reason}</p>
            <div className={s.actions}>
              {sign && c.by !== a.me && <>
                <button type="button" className={`${b.btn} ${b.primary}`}
                  onClick={() => a.act({ type: "fa-cat-decide", id: c.id,
                    verdict: "sign-off", by: a.me, on: a.today })}>
                  {say("act.signOff")}</button>
                <button type="button" className={`${b.btn} ${b.quiet}`}
                  onClick={() => a.act({ type: "fa-cat-decide", id: c.id,
                    verdict: "decline", by: a.me, on: a.today })}>
                  {say("act.decline")}</button></>}
              {c.by === a.me && <>
                <span className={s.muted}>{say("cat.notYours")}</span>
                <button type="button" className={`${b.btn} ${b.quiet}`}
                  onClick={() => a.act({ type: "fa-cat-withdraw", id: c.id,
                    by: a.me })}>{say("act.takeBack")}</button></>}
            </div>
          </div>
        </Card>))}
      {mayWork(a.seat) && (
        <Block title={say("cat.askTitle")} container>
          <div className={s.form}>
            <label className={s.field}>{say("form.category")}
              <select value={cat} onChange={(e) =>
                pick(e.target.value as CatId)}>
                {CATEGORIES.map((c) => <option key={c.id} value={c.id}>
                  {catName(c.id, a.lang)}</option>)}</select></label>
            <div className={s.grid2}>
              <label className={s.field}>{say("form.life")}
                <input inputMode="numeric" dir="ltr" value={life}
                  onChange={(e) => setLife(e.target.value)} /></label>
              <label className={s.field}>{say("cat.residualPct")}
                <input inputMode="numeric" dir="ltr" value={pct}
                  onChange={(e) => setPct(e.target.value)} /></label>
            </div>
            <label className={s.field}>{say("cat.reason")}
              <input value={reason}
                onChange={(e) => setReason(e.target.value)} /></label>
            {err !== "" && <p className={s.error} role="alert">{err}</p>}
            <div className={s.actions}>
              <button type="button" className={`${b.btn} ${b.primary}`}
                onClick={ask}>{say("cat.ask")}</button></div>
          </div>
        </Block>)}
      <Block title={say("cat.history")} informational>
        {w.changes.length === 0 && (
          <div className={s.flatEmpty}>
            <Empty compact title={say("cat.noHistory")} />
          </div>)}
        <ul className={s.rows}>
          {w.changes.map((c) => (
            <Card as="li" key={c.id} pad="md" informational
              className={s.row}>
              <div className={s.rowMain}>
                <strong>{catName(c.category, a.lang)}</strong>
                <span>{say("cat.line", { life: c.life, pct: c.residualPct })}
                </span>
                <span className={s.muted}>{say("cat.by", { who: a.who(c.by),
                  day: a.day(c.on) })} {c.reason}</span>
                {c.decidedBy !== null && <span className={s.muted}>
                  {say("cat.decided", { who: a.who(c.decidedBy),
                    day: a.day(c.decidedOn) })}</span>}
              </div>
              <div className={s.rowSide}>
                <Status state={c.state} word={say(`cs.${c.state}`)} /></div>
            </Card>))}
        </ul>
      </Block>
    </Page>
  );
}

import { useState } from "react";
import b from "../ui/button.module.css";
import { useToast } from "../ui/Toast";
import { nameByKey } from "./audience-util";
import { Empty, Field, Pill } from "./bits";
import { consentOf } from "./calc";
import type { ConsentChannel, MktConsent } from "./model";
import type { Mkt } from "./useMarketing";
import type { WordKey } from "./words";
import s from "./marketing.module.css";
import a from "./marketing-audiences.module.css";

type Show = "all" | "recorded" | "opted-out";
const statusWord = (st: MktConsent["status"]): WordKey =>
  `core.consent.${st}` as WordKey;
const chWord = (c: ConsentChannel): WordKey => `aud.ch.${c}` as WordKey;

/** Section 3: the register (newest first) and who stands where. */
export function AudienceConsent(p: { mkt: Mkt }) {
  const { mkt } = p;
  const { say, w } = mkt;
  const toast = useToast();
  const [show, setShow] = useState<Show>("all");
  const nameOf = nameByKey(mkt);
  const lines = [...w.consents].reverse().filter((c) =>
    show === "all" || c.status === show);
  const seen = new Set<string>();
  const standing: { key: string; channel: ConsentChannel }[] = [];
  for (const c of [...w.consents].reverse()) {
    const id = `${c.channel}|${c.key}`;
    if (!seen.has(id)) {
      seen.add(id);
      standing.push({ key: c.key, channel: c.channel });
    }
  }
  const set = (key: string, channel: ConsentChannel,
    status: "recorded" | "opted-out"): void => {
    mkt.act({ type: "mkt-consent-set", key, channel, status, by: mkt.me,
      on: mkt.today });
    toast.show(say(status === "recorded" ? "aud.con.done"
      : "aud.con.doneOut"));
  };
  return (
    <section className={a.section} id="aud-consent"
      aria-labelledby="aud-consent-h">
      <h2 className={s.h2} id="aud-consent-h">{say("aud.con.h2")}</h2>
      <p className={s.honest}>{say("aud.con.how")}</p>
      <h3 className={s.h2}>{say("aud.con.standing")}</h3>
      {standing.length === 0 ? <Empty text={say("aud.con.empty")} /> : (
        <ul className={s.list}>
          {standing.map(({ key, channel }) => {
            const now = consentOf(w.consents, key, channel);
            const who = nameOf(key);
            const label = (action: string): string =>
              say("aud.con.for", { action, who,
                channel: say(chWord(channel)) });
            return (
              <li key={`${channel}|${key}`} className={s.item}>
                <div className={s.itemMain}>
                  <strong>{who}</strong>
                  <span className={s.when}>
                    {say(chWord(channel))} ·{" "}
                    {say("aud.con.now", { s: say(statusWord(
                      now === "none" ? "recorded" : now)) })}</span>
                </div>
                {mkt.canWork && (
                  <div className={a.btnRow}>
                    {now !== "recorded" &&
                      (now !== "opted-out" || mkt.canManage) && (
                      <button type="button"
                        className={b.btn}
                        aria-label={label(say("aud.con.record"))}
                        onClick={() => set(key, channel, "recorded")}>
                        {say("aud.con.record")}</button>)}
                    {now !== "opted-out" && (
                      <button type="button"
                        className={b.btn}
                        aria-label={label(say("aud.con.optOut"))}
                        onClick={() => set(key, channel, "opted-out")}>
                        {say("aud.con.optOut")}</button>)}
                  </div>)}
              </li>);
          })}
        </ul>)}
      <h3 className={s.h2}>{say("aud.con.lines")}</h3>
      <div className={a.filterBar}>
        <Field label={say("aud.con.filter")}>
          <select value={show}
            onChange={(e) => setShow(e.target.value as Show)}>
            <option value="all">{say("aud.con.all")}</option>
            <option value="recorded">{say("core.consent.recorded")}
            </option>
            <option value="opted-out">{say("core.consent.opted-out")}
            </option>
          </select></Field>
      </div>
      {lines.length === 0 ? <Empty text={say("aud.con.empty")} /> : (
        <div className={s.scroll}>
          <table className={s.table}>
            <thead><tr>
              <th scope="col">{say("aud.con.who")}</th>
              <th scope="col">{say("aud.con.channel")}</th>
              <th scope="col">{say("aud.con.status")}</th>
              <th scope="col">{say("aud.con.when")}</th>
              <th scope="col">{say("aud.con.via")}</th>
              <th scope="col">{say("aud.con.by")}</th>
            </tr></thead>
            <tbody>
              {lines.map((c) => (
                <tr key={c.id}>
                  <td>{nameOf(c.key)}</td>
                  <td>{say(chWord(c.channel))}</td>
                  <td><Pill kind={c.status === "recorded" ? "won"
                    : "lost"}>{say(statusWord(c.status))}</Pill></td>
                  <td>{mkt.day(c.on)}</td>
                  <td>{say(`aud.via.${c.via}` as WordKey)}</td>
                  <td>{mkt.who(c.by)}</td>
                </tr>))}
            </tbody>
          </table>
        </div>)}
    </section>
  );
}

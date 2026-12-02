import { useState } from "react";
import { createT } from "../i18n/t";
import h from "../people/hiring/hiring.module.css";
import { Card, SectionHeader, StatTile } from "../ui/kit";
import { PageHead } from "../ui/templates";
import tp from "../ui/templates/templates.module.css";
import { Guard, SubNav, Why } from "./Bits";
import { leaveCovering, noticeOut } from "./model";
import { useLr } from "./use";
import { visibleIds } from "../demo/time-off";
import s from "./labourrules.module.css";

const ISO = /^\d{4}-\d{2}-\d{2}$/;

/** `#/labourrules/notice`: notice with leave, Article 35. */
export function NoticePage() {
  const o = useLr();
  const { say, data, state, lang, today } = o;
  const people = data.people.people().filter((p) => p.status !== "left" &&
    visibleIds(data, state).includes(p.id));
  const [who, setWho] = useState(people[0]?.id ?? "");
  const [on, setOn] = useState(today);
  const [leave, setLeave] = useState("");
  const [other, setOther] = useState(false);
  const [agreed, setAgreed] = useState("");
  const dateOk = ISO.test(on);
  const options = dateOk ? leaveCovering(data, state, who, on) : [];
  const leaveId = options.some((x) => x.id === leave) ? leave : "";
  const agreedOn = other && ISO.test(agreed) ? agreed : null;
  const out = dateOk && who !== "" ? noticeOut(data, state,
    { personId: who, noticeOn: on, leaveId: leaveId === "" ? null
      : leaveId, agreedOn }, createT(lang), say("agreedBad"),
    say("noticePack")) : null;
  return (
    <Guard>
      <div className={tp.page}>
        <PageHead title={say("noticeTitle")} lede={say("noticeLede")} />
        <SubNav here="notice" />
        <div className={s.pick}>
          <label className={h.field}>
            <span>{say("fldPerson")}</span>
            <select value={who} onChange={(e) => setWho(e.target.value)}>
              {people.map((p) => (
                <option key={p.id} value={p.id}>{p.name[lang]}</option>))}
            </select>
          </label>
          <label className={h.field}>
            <span>{say("fldNoticeOn")}</span>
            <input type="date" value={on}
              onChange={(e) => setOn(e.target.value)} />
          </label>
          <label className={h.field}>
            <span>{say("fldLeave")}</span>
            <select value={leaveId} onChange={(e) =>
              setLeave(e.target.value)}>
              <option value="">{say("leaveNone")}</option>
              {options.map((x) => (
                <option key={x.id} value={x.id}>{say("leaveOpt", {
                  type: x.type, from: o.day(x.from), to: o.day(x.to) })}
                {" ("}{x.state === "booked" ? say("leaveBooked")
                  : say("leaveWaiting")}{")"}</option>))}
            </select>
            {options.length === 0 && <small>{say("noLeave")}</small>}
          </label>
        </div>
        <label className={h.field}>
          <span><input type="checkbox" checked={other}
            onChange={(e) => setOther(e.target.checked)} />{" "}
          {say("fldAgreed")}</span>
        </label>
        {other && (
          <label className={h.field}>
            <span>{say("fldAgreedOn")}</span>
            <input type="date" value={agreed}
              onChange={(e) => setAgreed(e.target.value)} />
          </label>)}
        <Card as="section" container labelledBy="lr-res" pad="md">
          <div data-notice-result="">
            <SectionHeader id="lr-res" title={say("resHead")} />
            {out === null ? null : !out.ok
              ? <p className={s.line} role="alert">{out.text}</p> : (() => {
                const v = out.res.value;
                const basis = v.startBasis === "day-after-notice"
                  ? say("basisDay") : v.startBasis === "agreed-by-both-parties"
                    ? say("basisAgreed")
                    : say("basisReturn", { date: o.day(out.returnOn ?? "") });
                const lines = [basis, say("exNotice1"), say("exNotice2"),
                  say("exNotice3"), say("art35")];
                return (
                  <>
                    <p className={s.line} data-basis={v.startBasis}>
                      {basis}</p>
                    <div className={s.stats}>
                      <StatTile flat label={say("resStart")} value={
                        <span data-start="">
                          {o.day(v.noticeStartDate)}</span>} />
                      <StatTile flat label={say("resDays")}
                        value={out.base.noticeDays} />
                      <StatTile flat label={say("resLast")} value={
                        <span data-last="">{o.day(v.lastWorkingDate)}</span>} />
                      <StatTile flat label={say("resNoLeave")}
                        value={o.day(out.base.lastDay)} />
                      <StatTile flat label={say("resDue")}
                        value={o.day(v.settlementDueDate)} />
                    </div>
                    <p className={s.line}>{say("art35")}</p>
                    <div className={s.actions}>
                      <Why label={say("resLast")}
                        title={say("exNoticeTitle")}
                        lines={lines} trace={out.res.trace} />
                    </div>
                  </>
                );
              })()}
          </div>
        </Card>
      </div>
    </Guard>
  );
}

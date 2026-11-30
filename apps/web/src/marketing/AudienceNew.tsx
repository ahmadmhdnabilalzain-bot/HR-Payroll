import { useState } from "react";
import b from "../ui/button.module.css";
import { useToast } from "../ui/Toast";
import { SEGMENT_BASES, type SegmentBase } from "./model";
import { baseWord, peopleOf } from "./audience-util";
import { Field } from "./bits";
import type { Mkt } from "./useMarketing";
import type { WordKey } from "./words";
import s from "./marketing.module.css";
import a from "./marketing-audiences.module.css";

const STATES = ["new", "working", "qualified", "disqualified",
  "converted"] as const;

interface Draft {
  name: string; nameAr: string; base: SegmentBase; leadState: string;
  source: string; needEmail: boolean; needPhone: boolean;
}
const BLANK: Draft = { name: "", nameAr: "", base: "own", leadState: "",
  source: "", needEmail: false, needPhone: false };

/** The new-segment form, with a live preview of who it would hold. */
export function AudienceNew(p: { mkt: Mkt }) {
  const { mkt } = p;
  const { say } = mkt;
  const toast = useToast();
  const [f, setF] = useState<Draft>(BLANK);
  const [tried, setTried] = useState(false);
  const leads = f.base === "crm-leads";
  const seg = { base: f.base, leadState: leads ? f.leadState : "",
    source: leads ? f.source.trim().toLowerCase() : "",
    needEmail: f.needEmail, needPhone: f.needPhone };
  const people = peopleOf(mkt, seg);
  const nameBad = f.name.trim() === "";
  const save = (): void => {
    setTried(true);
    if (nameBad) return;
    mkt.act({ type: "mkt-segment-save", segment: { id: "",
      name: f.name.trim(), nameAr: f.nameAr.trim(), base: f.base,
      leadState: seg.leadState, source: seg.source,
      needEmail: f.needEmail, needPhone: f.needPhone },
    by: mkt.me, on: mkt.today });
    toast.show(say("aud.new.saved"));
    setF(BLANK);
    setTried(false);
  };
  if (!mkt.canManage) {
    return <>
      <h3 className={s.h2}>{say("aud.new.h2")}</h3>
      <p className={s.honest}>{say("aud.new.managers")}</p></>;
  }
  const set = <K extends keyof Draft>(k: K, v: Draft[K]): void =>
    setF({ ...f, [k]: v });
  return (
    <>
      <h3 className={s.h2}>{say("aud.new.h2")}</h3>
      <form className={s.form} noValidate onSubmit={(e) => {
        e.preventDefault(); save(); }}>
        <div className={s.grid2}>
          <Field label={`${say("aud.new.name")} *`}>
            <input value={f.name} aria-required
              onChange={(e) => set("name", e.target.value)} /></Field>
          <Field label={say("aud.new.nameAr")}>
            <input value={f.nameAr} dir="rtl"
              onChange={(e) => set("nameAr", e.target.value)} /></Field>
        </div>
        <Field label={say("aud.new.base")}>
          <select value={f.base} onChange={(e) =>
            set("base", e.target.value as SegmentBase)}>
            {SEGMENT_BASES.map((x) => (
              <option key={x} value={x}>{say(baseWord(x))}</option>))}
          </select></Field>
        {leads ? (
          <div className={s.grid2}>
            <Field label={say("aud.new.state")}>
              <select value={f.leadState} onChange={(e) =>
                set("leadState", e.target.value)}>
                <option value="">{say("aud.new.stateAny")}</option>
                {STATES.map((x) => (
                  <option key={x} value={x}>
                    {say(`core.ls.${x}` as WordKey)}</option>))}
              </select></Field>
            <Field label={say("aud.new.source")}
              hint={say("aud.new.sourceHint")}>
              <input value={f.source} dir="ltr"
                onChange={(e) => set("source", e.target.value)} /></Field>
          </div>) : <p className={s.muted}>{say("aud.new.leadOnly")}</p>}
        <div className={a.checks}>
          <label className={a.check}>
            <input type="checkbox" checked={f.needEmail}
              onChange={(e) => set("needEmail", e.target.checked)} />
            {say("aud.new.needEmail")}</label>
          <label className={a.check}>
            <input type="checkbox" checked={f.needPhone}
              onChange={(e) => set("needPhone", e.target.checked)} />
            {say("aud.new.needPhone")}</label>
        </div>
        <div className={s.panel} aria-live="polite">
          <strong>{say("aud.preview.h", { n: people.length })}</strong>
          {!mkt.crmOn && f.base !== "own" &&
            <p className={s.honest}>{say("aud.crmOff")}</p>}
          {people.length === 0 ? <p className={s.muted}>
            {say("aud.preview.none")}</p> : (
            <ul className={a.preview}>
              {people.slice(0, 10).map((x) => (
                <li key={`${x.origin}:${x.ref}`}>{x.name}</li>))}
            </ul>)}
          {people.length > 10 && <p className={s.muted}>
            {say("aud.preview.more", { n: people.length - 10 })}</p>}
        </div>
        {tried && nameBad &&
          <p className={s.error} role="alert">{say("aud.new.errName")}</p>}
        <div className={s.actions}>
          <button type="submit" className={`${b.btn} ${b.primary}`}>
            {say("aud.new.save")}</button>
        </div>
      </form>
    </>
  );
}

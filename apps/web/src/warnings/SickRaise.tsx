import { useState } from "react";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { Card } from "../ui/kit";
import { PageFoot, PageHead } from "../ui/templates";
import { useToast } from "../ui/Toast";
import { Block } from "./Block";
import { mayAct } from "./model";
import { caseOnSource, GROUNDS, sickSources, sourceByKey } from "./sick";
import { sickT } from "./sickWords";
import { referenceOf, sickOverlaps, type SickGround }
  from "./state";
import k from "./sick.module.css";
import s from "./warnings.module.css";

const GROUND_KEY = { "alcohol-drugs": "ground_alcohol",
  "safety-breach": "ground_safety" } as const;
const NOTE_KEY = { "alcohol-drugs": "groundNote_alcohol",
  "safety-breach": "groundNote_safety" } as const;

export const groundKey = (g: SickGround) => GROUND_KEY[g];

const Shut = (p: { title: string; text: string; back: string }) => (
  <section className={`${s.page} ${s.frame}`}>
    <PageHead title={p.title} back={{ label: p.back,
      href: hrefOf("warnings") }} />
    <p className={s.note} role="status">{p.text}</p>
    <PageFoot />
  </section>
);

/** `#/warnings/sick`: the sick absences HR may raise a case on, and the
 * cases already opened. HR and the General manager only. */
export function SickList() {
  const { lang, t } = useLocale();
  const say = sickT(lang);
  const { data, state } = useDemo();
  const hr = state.role === "hr" || state.role === "gm";
  if (!hr) {
    return <Shut title={say("title")} text={say("notYours")}
      back={t("warnings.title")} />;
  }
  const nm = (id: string): string => data.people.person(id)?.name[lang]
    ?? id;
  const rows = sickSources(data, state);
  return (
    <section className={`${s.page} ${s.frame}`} aria-labelledby="sk-h">
      <PageHead id="sk-h" title={say("title")} lede={say("lede")}
        back={{ label: t("warnings.title"), href: hrefOf("warnings") }} />
      <Block title={say("sickTitle")}>
        {rows.length === 0 ? (
          <p className={s.muted} data-testid="sick-none">
            {say("sickNone")}</p>
        ) : (
          <Card container pad="none" variant="flat">
            <ul className={s.cardList} data-testid="sick-list">
              {rows.map((r) => {
                const open = caseOnSource(state, r.key);
                return (
                  <li key={r.key} className={s.cardRow}>
                    <a href={hrefOf("absence", "person", r.employeeId)}>
                      {nm(r.employeeId)}</a>
                    <span className={s.lineEnd}>{say("sickLine", {
                      from: formatDate(r.startDate, lang),
                      to: formatDate(r.endDate, lang),
                      count: r.days.length })}</span>
                    {open === undefined
                      ? <a className={`${b.btn} ${b.secondary}`}
                        href={hrefOf("warnings", "sick", r.key)}>
                        {say("raise")}</a>
                      : <a className={`${b.btn} ${b.quiet}`}
                        href={hrefOf("warnings", open.id)}>
                        {say("openIt", { ref: open.reference })}</a>}
                  </li>);
              })}
            </ul></Card>)}
      </Block>
      <PageFoot />
    </section>
  );
}

/** `#/warnings/sick/<rec:id|req:id>`: choose the ground and note the
 * evidence held, then open the case. Opening only records. */
export function SickRaise(p: { source: string }) {
  const { lang, t } = useLocale();
  const say = sickT(lang);
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const [ground, setGround] = useState<SickGround>("alcohol-drugs");
  const [authority, setAuthority] = useState(false);
  const [medical, setMedical] = useState(false);
  const [aware, setAware] = useState(false);
  const [refused, setRefused] = useState(false);
  const src = sourceByKey(data, state, p.source);
  const back = { label: say("title"), href: hrefOf("warnings", "sick") };
  const hr = state.role === "hr" || state.role === "gm";
  if (!hr) {
    return <Shut title={say("title")} text={say("notYours")}
      back={t("warnings.title")} />;
  }
  if (src === undefined || caseOnSource(state, p.source) !== undefined ||
    !mayAct(data, state, src.employeeId)) {
    return (
      <section className={`${s.page} ${s.frame}`}>
        <PageHead title={say("title")} back={back} />
        <p className={s.note} role="status">{say("raiseGone")}</p>
        <PageFoot />
      </section>
    );
  }
  const name = data.people.person(src.employeeId)?.name[lang]
    ?? src.employeeId;
  const me = personFor(data, state.role);
  const on = data.people.asOf;
  return (
    <section className={`${s.page} ${s.frame}`} aria-labelledby="sr-h">
      <PageHead id="sr-h" title={say("raiseHead", { name })}
        lede={say("raiseLede")} back={back} />
      <Block title={say("daysTitle")}>
        <Card container pad="none" variant="flat">
          <ul className={s.cardList}>
            {src.days.map((d) => (
              <li key={d} className={s.cardRow}>
                <span>{formatDate(d, lang)}</span></li>))}
          </ul></Card>
        <p className={s.muted}>
          <a href={hrefOf("absence", "person", src.employeeId)}>
            {say("openAbsence")}</a></p>
      </Block>
      <Card pad="md" className={s.block}>
      <fieldset className={s.bare}>
        <legend className={s.h2}>{say("groundTitle")}</legend>
        {GROUNDS.map((g) => (
          <div key={g}>
            <label className={k.opt}>
              <input type="radio" name="sick-ground" value={g}
                checked={ground === g}
                onChange={() => setGround(g)} />
              {say(GROUND_KEY[g])}</label>
            <p className={k.hint}>{say(NOTE_KEY[g])}</p>
          </div>))}
      </fieldset>
      </Card>
      <Card pad="md" className={s.block}>
      <fieldset className={s.bare}>
        <legend className={s.h2}>{say("evidenceTitle")}</legend>
        <label className={k.opt}>
          <input type="checkbox" checked={authority}
            onChange={(e) => setAuthority(e.target.checked)} />
          {say("chk_authority")}</label>
        <p className={k.hint}>{ground === "alcohol-drugs"
          ? say("required") : say("optional")}</p>
        {ground === "safety-breach" && (
          <label className={k.opt}>
            <input type="checkbox" checked={aware}
              onChange={(e) => setAware(e.target.checked)} />
            {say("chk_awareness")}</label>)}
        <p className={k.opt}>{say("chk_statement")}{": "}
          {say("heldNo")}</p>
        <label className={k.opt}>
          <input type="checkbox" checked={medical}
            onChange={(e) => setMedical(e.target.checked)} />
          {say("chk_medical")}</label>
      </fieldset>
      </Card>
      {refused ? <p className={s.note} role="alert"
        data-testid="sick-overlap">{say("raiseOverlap")}</p> : null}
      <div className={s.row}>
        <button type="button" className={`${b.btn} ${b.primary}`}
          onClick={() => {
            const draft = {
              employeeId: src.employeeId, ground, source: p.source,
              days: src.days, authorityReport: authority,
              medicalReport: medical, awareness: ground === "safety-breach"
                && aware, bookedOn: on, bookedBy: me };
            // The reducer refuses a day another case already holds:
            // say so here, and neither toast nor leave the page.
            if (sickOverlaps(state.warnCases, draft)) {
              setRefused(true);
              return;
            }
            setRefused(false);
            dispatch({ type: "warn-sick-open", draft });
            toast.show(say("toastOpened"));
            location.hash = hrefOf("warnings",
              `warn-${state.warnSeq}`);
          }}>{say("openCase")}</button>
        <a className={`${b.btn} ${b.quiet}`} href={back.href}>
          {t("warnings.cancel")}</a>
      </div>
      <p className={s.muted}>{referenceOf(on, state.warnSeq)}</p>
      <PageFoot />
    </section>
  );
}

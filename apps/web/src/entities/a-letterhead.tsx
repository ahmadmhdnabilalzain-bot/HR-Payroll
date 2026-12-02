import { useState } from "react";
import { useDemo } from "../demo/state";
import { meOf, stampNow } from "../payrun/flow/view";
import b from "../ui/button.module.css";
import { draftOf, readDraft, type Draft } from "./a-profile";
import { accessOf } from "./access";
import { Card, SectionHeader } from "../ui/kit";
import type { Entity, Letterhead } from "./types";
import { useWords, type Say } from "./words";
import s from "./overview.module.css";

type Field = [keyof Draft, string, "en" | "ar" | undefined];

const CALENDAR: Field[] = [["cut", "a.pf.cutOff", undefined],
  ["pay", "a.pf.payDay", undefined]];
const LETTER: Field[] = [["l1en", "a.pf.line1En", "en"],
  ["l1ar", "a.pf.line1Ar", "ar"], ["l2en", "a.pf.line2En", "en"],
  ["l2ar", "a.pf.line2Ar", "ar"], ["phone", "a.pf.phone", undefined],
  ["email", "a.pf.email", undefined], ["fen", "a.pf.footEn", "en"],
  ["far", "a.pf.footAr", "ar"]];

/** The pay calendar and letterhead form, with a live preview. HR and
 * the General manager save; everyone else reads. Saving writes one
 * audit line and the page shows the saved values (entityNow). */
export function ProfileForm(p: { e: Entity }) {
  const { data, state, dispatch } = useDemo();
  const say = useWords();
  const [d, setD] = useState<Draft>(() => draftOf(p.e));
  const [saved, setSaved] = useState(false);
  const may = accessOf(state).office;
  const r = readDraft(d);
  const set = (k: keyof Draft, v: string): void => {
    setD({ ...d, [k]: v });
    setSaved(false);
  };
  const input = ([k, label, lang]: Field) => (
    <label key={k} className={s.field}>
      <span>{say(label)}</span>
      <input value={d[k]} readOnly={!may} className={s.input}
        inputMode={k === "cut" || k === "pay" ? "numeric" : undefined}
        {...(lang === undefined ? { dir: "auto" as const }
          : { lang, dir: lang === "ar" ? "rtl" as const : "ltr" as const })}
        onChange={(ev) => set(k, ev.target.value)} />
    </label>
  );
  return (
    <>
      <form className={s.page} onSubmit={(ev) => {
        ev.preventDefault();
        if (!may || !r.ok) return;
        dispatch({ type: "ent-profile-save", entityId: p.e.id,
          calendar: r.calendar, letterhead: r.letterhead,
          by: meOf(data, state), on: stampNow(data) });
        setSaved(true);
      }}>
        <Card as="div" container pad="md">
          <SectionHeader level={2} title={say("a.pf.calendar")} />
          <p className={s.note}>{say("a.pf.calendarNote")}</p>
          <div className={s.row}>{CALENDAR.map(input)}</div>
        </Card>
        <Card as="div" container pad="md">
          <SectionHeader level={2} title={say("a.pf.letterhead")} />
          <div className={s.fields}>{LETTER.map(input)}</div>
        </Card>
        {!r.ok && <p role="alert">{say(r.why)}</p>}
        {may ? (
          <div className={s.row}>
            <button type="submit" className={`${b.btn} ${b.primary}`}
              disabled={!r.ok}>{say("a.pf.save")}</button>
            <p role="status" className={s.note}>
              {saved ? say("a.pf.saved") : ""}</p>
          </div>
        ) : <p className={s.note}>{say("a.pf.readOnly")}</p>}
      </form>
      {r.ok && <Preview l={r.letterhead} say={say} />}
    </>
  );
}

/** What a letter's head and foot will look like: ink on paper, text
 * only, one block per language. */
function Preview(p: { l: Letterhead; say: Say }) {
  const side = (lang: "en" | "ar") => (
    <div lang={lang} dir={lang === "ar" ? "rtl" : "ltr"}
      data-testid={`letterhead-${lang}`}>
      <Card variant="flat" informational pad="md" className={s.paper}>
        <strong>{p.l.line1[lang]}</strong>
        <span>{p.l.line2[lang]}</span>
        <span dir="ltr">{p.l.phone} {"·"} {p.l.email}</span>
        <hr />
        <span className={s.note}>{p.l.footer[lang]}</span>
      </Card>
    </div>
  );
  return (
    <Card as="section" informational ariaLabel={p.say("a.pf.preview")}
      pad="md">
      <SectionHeader level={2} title={p.say("a.pf.preview")} />
      <div className={s.papers}>{side("en")}{side("ar")}</div>
    </Card>
  );
}

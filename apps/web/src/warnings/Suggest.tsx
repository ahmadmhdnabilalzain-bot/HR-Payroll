import { use, useState } from "react";
import { loadTimeSource } from "../demo/data/time-load";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { PageFoot, PageHead } from "../ui/templates";
import { useToast } from "../ui/Toast";
import { composeLetter, ruleWord, rungWord } from "./letter";
import { mayAct } from "./model";
import { referenceOf } from "./state";
import { draftOf, parseSuggestionId, suggestionsFor, type Suggestion }
  from "./suggest";
import s from "./warnings.module.css";

/** HR's three choices on a suggestion: book it, or decline it with a
 * reason. Signing off comes after the person's statement, on the case. */
export function SuggestActions(p: { g: Suggestion }) {
  const { t } = useLocale();
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const [reason, setReason] = useState("");
  const g = p.g;
  if (!mayAct(data, state, g.employeeId)) return null;
  const me = personFor(data, state.role);
  const on = data.people.asOf;
  const ref = referenceOf(on, state.warnSeq);
  const letter = (): ReturnType<typeof composeLetter> => composeLetter(
    data, { ...g, facts: g.facts, reference: ref, on },
    state.warnSettings);
  return (
    <div className={s.block}>
      <div className={s.row}>
        <button type="button" className={`${b.btn} ${b.primary}`}
          onClick={() => {
            dispatch({ type: "warn-book", draft: draftOf(g, me, on,
              letter()) });
            toast.show(t("warnings.toastBooked"));
            location.hash = hrefOf("warnings", `warn-${state.warnSeq}`);
          }}>{t("warnings.book")}</button>
      </div>
      <div className={s.field}>
        <label className={s.label} htmlFor="warn-decline-why">
          {t("warnings.declineLabel")}</label>
        <input id="warn-decline-why" className={s.input} type="text"
          value={reason} onChange={(e) => setReason(e.target.value)} />
      </div>
      <div className={s.row}>
        <button type="button" className={`${b.btn} ${b.secondary}`}
          disabled={reason.trim() === ""} onClick={() => {
            dispatch({ type: "warn-decline", reason, draft: draftOf(g, me,
              on, letter()) });
            toast.show(t("warnings.toastDeclined"));
            location.hash = hrefOf("warnings");
          }}>{t("warnings.decline")}</button>
      </div>
    </div>
  );
}

/** One line per event the rule counted, with the minutes when it has
 * them. */
export function FactList(p: { g: Suggestion }) {
  const { lang, t } = useLocale();
  return (
    <ul className={s.list}>
      {p.g.facts.map((f) => (
        <li key={f.date} className={s.line}>
          <span>{formatDate(f.date, lang)}</span>
          {f.minutes > 0 && <span className={s.lineEnd}>
            {t(p.g.ruleId === "late" ? "warnings.minLate"
              : "warnings.minWorked", { count: f.minutes })}</span>}
        </li>))}
    </ul>
  );
}

/** `#/warnings/suggest/<person>:<rule>`: what the rule saw, the step
 * on the ladder, the clocks and the letter that would be held. */
export function SuggestPage(p: { id: string }) {
  const { lang, t } = useLocale();
  const { data, state } = useDemo();
  const time = use(loadTimeSource()).data;
  const back = { label: t("warnings.title"), href: hrefOf("warnings") };
  const parsed = parseSuggestionId(p.id);
  const may = state.role === "hr" || state.role === "gm";
  const g = parsed === null || !may ? undefined
    : suggestionsFor(data, state, time, parsed.employeeId)
      .find((x) => x.ruleId === parsed.ruleId);
  if (g === undefined) {
    return (
      <section className={`${s.page} ${s.frame}`}>
        <PageHead title={t("warnings.suggestTitle")} back={back} />
        <p className={s.note} role="status">{t("warnings.suggestGone")}</p>
        <PageFoot />
      </section>
    );
  }
  const person = data.people.person(g.employeeId);
  const on = data.people.asOf;
  const letter = composeLetter(data, { ...g, reference: referenceOf(on,
    state.warnSeq), on }, state.warnSettings);
  const day = (iso: string): string => formatDate(iso, lang);
  return (
    <section className={`${s.page} ${s.frame}`} aria-labelledby="sg-h">
      <PageHead id="sg-h" title={t("warnings.suggestHead",
        { name: person?.name[lang] ?? g.employeeId })}
      lede={t("warnings.suggestLede")} back={back} />
      <div className={s.split}>
        <div className={s.page}>
          <div className={s.block}>
            <h2 className={s.h2}>{t("warnings.whatSeen")}</h2>
            <p>{t("warnings.seenLine", { count: g.facts.length,
              days: g.windowDays, rule: ruleWord(g.ruleId, lang) })}</p>
            <FactList g={g} />
            <p className={s.muted}>
              <a href={hrefOf("time-off", "attendance")}>
                {t("warnings.openAttendance")}</a>{" · "}
              <a href={hrefOf("absence", "person", g.employeeId)}>
                {t("warnings.openAbsence")}</a></p>
          </div>
          <div className={s.block}>
            <h2 className={s.h2}>{t("warnings.letterTitle")}</h2>
            <pre className={s.letter} data-testid="warn-letter-preview">
              {letter[lang]}</pre>
            <p className={s.muted}>{t("warnings.letterPreviewNote")}</p>
          </div>
        </div>
        <aside className={s.block} aria-label={t("warnings.decideTitle")}>
          <h2 className={s.h2}>{t("warnings.decideTitle")}</h2>
          <dl className={s.facts}>
            <dt>{t("warnings.step")}</dt>
            <dd>{rungWord(g.rung, lang)}</dd>
            <dt>{t("warnings.lastEvent")}</dt>
            <dd>{day(g.lastDate)}</dd>
            <dt>{t("warnings.discoverClock")}</dt>
            <dd>{g.discoverLeft >= 0 ? t("warnings.daysLeft",
              { count: g.discoverLeft }) : t("warnings.daysPast",
              { count: -g.discoverLeft })}</dd>
          </dl>
          {g.ladderEnded && <p className={s.note} role="status">
            {t("warnings.ladderEnded")}</p>}
          <p className={s.muted}>{t("warnings.hrDecides")}</p>
          <SuggestActions g={g} />
        </aside>
      </div>
      <PageFoot />
    </section>
  );
}

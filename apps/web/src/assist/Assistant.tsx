import { useEffect, useMemo, useRef, useState } from "react";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { PageHead } from "../ui/templates";
import type { Ctx } from "./answer-types";
import { Result } from "./Result";
import { suggestions } from "./match";
import { respond, type Outcome } from "./respond";
import { useSay } from "./words";
import s from "./assist.module.css";

const refOf = (o: Outcome): string => o.kind === "answer" ? o.rule.id
  : o.kind === "denied" ? `denied:${o.rule.id}` : "none";

/**
 * The Assistant page: a question box, the questions the role may ask as
 * chips, and the last answer with its rule, its records and its drawer.
 * A question in the address (`#/assist/ask/<question>`, from the Rules
 * page) is asked once on arrival. Every question writes one audit line
 * (the rule's id, never the words).
 */
export function Assistant(p: { question: string }) {
  const { data, state, dispatch } = useDemo();
  const { lang } = useLocale();
  const say = useSay();
  const [text, setText] = useState(p.question);
  const [shown, setShown] = useState<Outcome | null>(null);
  const done = useRef<string | null>(null);
  const out = useRef<HTMLDivElement>(null);
  const me = personFor(data, state.role);
  const ctx = useMemo<Ctx>(() => ({ d: data, s: state, role: state.role,
    lang, me }), [data, state, lang, me]);
  const ask = (q: string): void => {
    const o = respond(q, ctx);
    setShown(o);
    dispatch({ type: "assist-log", entry: { kind: "ask", ref: refOf(o),
      by: me, on: data.people.asOf } });
    queueMicrotask(() => out.current?.focus());
  };
  useEffect(() => {
    if (p.question === "" || done.current === p.question) return;
    done.current = p.question;
    setText(p.question);
    ask(p.question);
  // The question is asked once per address; `ask` changes every render.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p.question]);
  return (
    <div className={s.page}>
      <PageHead title={say("a.title")} lede={say("a.lede")} />
      <p className={s.how}><strong>{say("a.how.head")}.</strong>{" "}
        {say("a.how.text")}{" "}
        <a href={hrefOf("assist", "rules")}>{say("a.rulesLink")}</a></p>
      <form className={s.form} onSubmit={(e) => {
        e.preventDefault();
        if (text.trim() !== "") ask(text);
      }}>
        <input id="assist-q" className={s.input} type="text" value={text}
          autoComplete="off" enterKeyHint="go"
          aria-label={say("a.ask")} placeholder={say("a.placeholder")}
          onChange={(e) => setText(e.target.value)} />
        <button type="submit" className={`${b.btn} ${b.primary}`}
          disabled={text.trim() === ""}>{say("a.go")}</button>
      </form>
      <section aria-labelledby="assist-chips">
        <h2 id="assist-chips" className={s.h}>{say("a.chips")}</h2>
        <ul className={s.chips}>
          {suggestions(state.role, lang).map((q) => (
            <li key={q}>
              <button type="button" className={s.chip} onClick={() => {
                setText(q);
                ask(q);
              }}>{q}</button>
            </li>
          ))}
        </ul>
      </section>
      <div ref={out} tabIndex={-1} role="status" aria-live="polite"
        className={s.page}>
        {shown !== null && <Result outcome={shown} ctx={ctx}
          onAsk={(q) => {
            setText(q);
            ask(q);
          }} />}
      </div>
    </div>
  );
}

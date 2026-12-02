import { useEffect, useMemo, useRef, useState } from "react";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { Card, IconChip, SectionHeader } from "../ui/kit";
import { MessageCircleQuestion } from "../ui/kit/icons";
import { amountsHidden } from "../ui/mask";
import { PageHead } from "../ui/templates";
import type { Ctx } from "./answer-types";
import { Result } from "./Result";
import { suggestions } from "./match";
import { askAssistant } from "./ai/ask";
import type { AssistantTurn } from "./ai/contract";
import { useSay } from "./words";
import s from "./assist.module.css";
import tpl from "../ui/templates/templates.module.css";

const refOf = (p: AssistantTurn["response"]["path"]): string =>
  p.kind === "rules" ? p.ruleId : p.kind === "denied"
    ? `denied:${p.ruleId}` : p.kind === "guard" ? `guard:${p.code}`
      : "none";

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
  const [shown, setShown] = useState<AssistantTurn | null>(null);
  const done = useRef<string | null>(null);
  const latest = useRef(0);
  const out = useRef<HTMLDivElement>(null);
  const me = personFor(data, state.role);
  const ctx = useMemo<Ctx>(() => ({ d: data, s: state, role: state.role,
    lang, me }), [data, state, lang, me]);
  const ask = (q: string): void => {
    const n = ++latest.current;
    void askAssistant(q, ctx, { settings: state.aiSettings,
      requestId: `q-${state.assistLog.length + 1}`, on: data.people.asOf,
      hideAmounts: amountsHidden(state) })
      .then((turn) => {
        if (n !== latest.current) return;
        const r = turn.response;
        setShown(turn);
        dispatch({ type: "assist-log", entry: { kind: "ask",
          ref: refOf(r.path), by: me, on: data.people.asOf,
          provider: r.provider.label.en, path: r.path.kind,
          masked: r.guard.masked, removed: r.guard.redactionTotal } });
        queueMicrotask(() => out.current?.focus());
      });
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
    <div className={`${tpl.page} ${s.page}`}>
      <PageHead title={say("a.title")} lede={say("a.lede")} />
      <Card variant="tinted" tone="info" pad="sm" informational>
        <p className={s.demo} data-testid="assist-demo">{say("ai.demo")}</p>
      </Card>
      <Card container pad="md">
        <p className={s.how}><strong>{say("a.how.head")}.</strong>{" "}
          {say("a.how.text")}{" "}
          <a href={hrefOf("assist", "rules")}>{say("a.rulesLink")}</a></p>
      </Card>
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
      <Card as="section" labelledBy="assist-chips" container pad="md">
        <div className={s.body}>
          <SectionHeader id="assist-chips" title={(
            <span className={s.titleRow}>
              <IconChip icon={MessageCircleQuestion} size={28} />
              {say("a.chips")}
            </span>)} />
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
        </div>
      </Card>
      <div ref={out} tabIndex={-1} role="status" aria-live="polite"
        className={`${s.page} ${s.out}`}>
        {shown !== null && <Result turn={shown} ctx={ctx}
          onAsk={(q) => {
            setText(q);
            ask(q);
          }} />}
      </div>
    </div>
  );
}

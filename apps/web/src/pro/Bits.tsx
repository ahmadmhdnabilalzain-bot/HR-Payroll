import { useState, type ReactNode } from "react";
import type { RequiredDoc } from "../demo/data/pro-types";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { useMaskText } from "../ui/mask";
import { useToast } from "../ui/Toast";
import { dayText } from "../people/words";
import type { CaseView, Reminder } from "./model";
import s from "./pro.module.css";
import { useProWords } from "./words";

/** The seven steps of a case; the reached ones are filled. */
export function Steps(p: { c: CaseView }) {
  const { data } = useDemo();
  const say = useProWords();
  const at = data.pro.steps.indexOf(p.c.status);
  return (
    <ol className={s.steps} aria-label={say("bit.steps")}>
      {data.pro.steps.map((x, i) => (
        <li key={x} data-done={i <= at}
          {...(i === at ? { "aria-current": "step" as const } : {})}>
          {data.pro.stepWord[x]}
        </li>
      ))}
    </ol>
  );
}

/** What is on file (attached by itself) and what is still to come. */
export function DocList(p: { docs: RequiredDoc[]; sent?: string[] }) {
  const say = useProWords();
  return (
    <ul className={s.list} aria-label={say("bit.reqDocs")}>
      {p.docs.map((x) => (
        <li key={x.id}>
          <span>{x.label}</span>
          <span className={s.chip}>
            {x.file !== null ? say("bit.onFile", { name: x.file.name,
              size: x.file.size }) : say("bit.missing")}
          </span>
        </li>
      ))}
      {(p.sent ?? []).map((f) => (
        <li key={f}><span>{say("bit.sentHr")}</span>
          <span className={s.chip}>{f}</span></li>
      ))}
    </ul>
  );
}

/** The automatic follow-up: what will happen, so no one has to remember. */
export function Reminders(p: { list: Reminder[] }) {
  const say = useProWords();
  const word = { scheduled: say("bit.sched"), due: say("bit.due"),
    stopped: say("bit.stopped") } as const;
  return (
    <ul className={s.list} aria-label={say("bit.auto")}>
      {p.list.map((r) => (
        <li key={r.on}>
          <span>{r.what}</span>
          <span className={s.meta}>{dayText(r.on, "en")} · {word[r.state]}
          </span>
        </li>
      ))}
    </ul>
  );
}

/** The comment thread of a case, for HR or for the PRO. */
export function Thread(p: { c: CaseView; as: "hr" | "pro"; who: string;
  /** Read-only: the thread without the form. */
  readOnly?: boolean }) {
  const { data, dispatch } = useDemo();
  const toast = useToast();
  const { lang } = useLocale();
  const mask = useMaskText();
  const say = useProWords();
  const [text, setText] = useState("");
  const send = (): void => {
    if (text.trim() === "") return;
    dispatch({ type: "pro-say", msg: { caseId: p.c.case.id, from: p.as,
      who: p.who, text, on: data.expiry.asOf } });
    setText("");
    toast.show(say("bit.added"));
  };
  return (
    <div className={s.block}>
      {p.c.messages.length === 0
        ? <p className={s.meta}>{say("bit.none")}</p> : (
          <ul className={s.thread} aria-label={say("bit.comments")}>
            {p.c.messages.map((m) => (
              <li key={m.id} data-from={m.from}>
                <span className={s.meta}>{m.who} · {dayText(m.on, lang)}
                </span>
                <span>{p.as === "hr" ? mask(m.text) : m.text}</span>
              </li>
            ))}
          </ul>
        )}
      {p.readOnly !== true && (
        <div className={s.field}>
          <label htmlFor={`say-${p.as}`}>{say("bit.addLabel")}</label>
          <textarea id={`say-${p.as}`} value={text}
            onChange={(e) => setText(e.target.value)} />
          <span className={s.row}>
            <button type="button" className={`${b.btn} ${b.secondary}`}
              disabled={text.trim() === ""} onClick={send}>
              {say("bit.addBtn")}
            </button>
          </span>
        </div>
      )}
    </div>
  );
}

/** A labelled list of facts. */
export function Facts(p: { items: [string, ReactNode][] }) {
  return (
    <dl className={s.kv}>
      {p.items.map(([k, v]) => (
        <div key={k} style={{ display: "contents" }}>
          <dt>{k}</dt><dd>{v}</dd>
        </div>
      ))}
    </dl>
  );
}

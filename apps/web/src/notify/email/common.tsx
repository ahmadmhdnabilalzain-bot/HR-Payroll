import type { ReactNode } from "react";
import { useDemo } from "../../demo/state";
import { personFor } from "../../demo/time-off";
import { useLocale } from "../../i18n/LocaleProvider";
import { actorOf } from "../../setup/rules/actor";
import { COPY, STATE_NAME, say, type CopyKey } from "./copy";
import { prefOf, type Stamp } from "./state";
import s from "./email.module.css";

export function useEmailView() {
  const { data, state, dispatch } = useDemo();
  const { lang } = useLocale();
  const me = personFor(data, state.role);
  const actor = actorOf(data, state);
  const by: Stamp = { who: actor.who, role: actor.role, on: actor.on };
  const person = data.people.person(me);
  const myAddress = prefOf(state.notifyEmail, me).address ??
    person?.email ?? "";
  const canEdit = state.role === "hr" || state.role === "gm";
  const t = (k: CopyKey): string => say(lang, k);
  return { data, state, dispatch, lang, me, by, person, myAddress,
    canEdit, ne: state.notifyEmail, t, day: actor.on };
}

export function Banner() {
  const { lang } = useLocale();
  return <p className={s.banner} role="note">{COPY.banner[lang]}</p>;
}

const TONE = { delivered: "ok", failed: "danger", queued: "warn",
  skipped: "warn" } as const;

/** A state is a word and a dot, never colour alone. */
export function StateWord(p: { state: keyof typeof TONE }) {
  const { lang } = useLocale();
  return (
    <span className={s.status}>
      <span className={s.dot} data-tone={TONE[p.state]}
        aria-hidden="true" />
      <span>{(STATE_NAME[p.state] ?? STATE_NAME["queued"]!)[lang]}</span>
    </span>
  );
}

export function Block(p: { title: string; children: ReactNode }) {
  return (
    <div className={s.block}>
      <h2 className={s.h2}>{p.title}</h2>
      {p.children}
    </div>
  );
}

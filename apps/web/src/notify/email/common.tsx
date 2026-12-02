import type { ReactNode } from "react";
import { useDemo } from "../../demo/state";
import { personFor } from "../../demo/time-off";
import { useLocale } from "../../i18n/LocaleProvider";
import { actorOf } from "../../setup/rules/actor";
import { Card, SectionHeader, StatusChip } from "../../ui/kit";
import type { KitTone } from "../../ui/kit/tone";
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

/** The demo note: informs, so it is an informational tinted card. */
export function Banner() {
  const { lang } = useLocale();
  return (
    <Card variant="tinted" tone="info" informational pad="sm">
      <p className={s.banner} role="note">{COPY.banner[lang]}</p>
    </Card>
  );
}

const TONE: Record<"delivered" | "failed" | "queued" | "skipped",
  KitTone> = { delivered: "positive", failed: "critical",
  queued: "attention", skipped: "attention" };

/** A state is an icon and a word, never colour alone. */
export function StateWord(p: { state: keyof typeof TONE }) {
  const { lang } = useLocale();
  return (
    <StatusChip tone={TONE[p.state]} quiet>
      {(STATE_NAME[p.state] ?? STATE_NAME["queued"]!)[lang]}
    </StatusChip>
  );
}

/** A titled block of the page: a kit card with its heading. The card
 * holds form controls, so it is a container, not a control itself. It
 * takes no accessible name of its own: the heading is its title, and a
 * name copied from the heading would clash with a field or a table
 * inside it of the same label (one name, two elements). */
export function Block(p: { title: string; children: ReactNode }) {
  return (
    <Card pad="md" container className={s.block}>
      <SectionHeader level={2} title={p.title} />
      {p.children}
    </Card>
  );
}

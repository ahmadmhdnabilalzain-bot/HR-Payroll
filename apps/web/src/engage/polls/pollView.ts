import { useMemo } from "react";
import type { DemoData } from "../../demo/data/types";
import { useDemo } from "../../demo/state";
import { personFor } from "../../demo/time-off";
import { useLocale } from "../../i18n/LocaleProvider";
import { useToast } from "../../ui/Toast";
import type { PollAction } from "./state";
import type { Poll, PollAudience, PollKind, PollPhase } from "./types";
import { sayPoll, type PollWord, type SayPoll } from "./words";

/**
 * What every Polls screen reads: the demo data, the polls, who is
 * looking, the words, the demo's clock and one way to act. The clock is
 * the demo's (`people.asOf`), never the real one.
 */
export const PHASE_WORD: Record<PollPhase, PollWord> = {
  draft: "pl.phase.draft", scheduled: "pl.phase.scheduled",
  open: "pl.phase.open", closed: "pl.phase.closed",
};

export const KIND_WORD: Record<PollKind, PollWord> = {
  single: "pl.kind.single", multi: "pl.kind.multi",
};

/** Is this person asked: everyone, their department, or a named list. */
export function inAudience(d: DemoData, p: Poll, me: string): boolean {
  const a = p.audience;
  if (a.kind === "company") return true;
  if (a.kind === "list") return a.ids.includes(me);
  return d.people.person(me)?.departmentId === a.departmentId;
}

export interface Who {
  d: DemoData;
  me: string;
  reader: boolean;
  canBuild: boolean;
}

/** Drafts: HR only. Published: readers, the author, and those asked. */
export function canSeePoll(w: Who, p: Poll): boolean {
  if (p.status === "draft") return w.canBuild;
  return w.reader || p.createdBy === w.me || inAudience(w.d, p, w.me);
}

export function audienceLabel(
  x: { d: DemoData; lang: "en" | "ar"; say: SayPoll }, a: PollAudience,
): string {
  if (a.kind === "company") return x.say("pl.aud.company");
  if (a.kind === "list") return x.say("pl.aud.listN", { n: a.ids.length });
  return x.d.people.departments().find((r) => r.id === a.departmentId)
    ?.name[x.lang] ?? a.departmentId;
}

export function usePolls() {
  const { data: d, state: s, dispatch } = useDemo();
  const { lang } = useLocale();
  const toast = useToast();
  const say = useMemo<SayPoll>(() => sayPoll(lang), [lang]);
  const me = personFor(d, s.role);
  const today = d.people.asOf;
  const reader = s.role === "hr" || s.role === "gm";
  const canBuild = s.role === "hr" && !s.readOnly;
  const act = (a: PollAction, said: PollWord): void => {
    dispatch(a);
    toast.show(say(said));
  };
  return {
    d, lang, say, me, today, reader, canBuild,
    hr: s.role === "hr",
    canVote: !s.readOnly,
    polls: s.xpolls,
    nameOf: (id: string): string => d.people.person(id)?.name[lang] ?? id,
    act,
  };
}

export type PollsCtx = ReturnType<typeof usePolls>;

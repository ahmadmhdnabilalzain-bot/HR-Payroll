import type { ReactNode } from "react";
import { useDemo } from "../demo/state";
import { Card } from "../ui/kit";
import { choicesOf, KINDS, type Audience, type AudienceKind }
  from "./audience";
import { peopleNow } from "./model";
import { useSay, type Say, type WordKey } from "./words";
import s from "./intranet.module.css";

/** A line of information (a note, a read-only reminder) in a tint. */
export function Notice(p: { live?: boolean; children: ReactNode }) {
  return (
    <Card variant="tinted" tone="info" pad="sm" informational>
      <p className={s.note}
        role={p.live === true ? "status" : undefined}>{p.children}</p>
    </Card>);
}

const KIND_WORD: Record<AudienceKind, WordKey> = { all: "audAll",
  department: "audDepartment", location: "audLocation", role: "audRole" };

const KIND_PICK: Record<AudienceKind, WordKey> = { all: "audAll",
  department: "kDepartment", location: "kLocation", role: "kRole" };

/** "Everyone", "Department: Finance", in the reader's language. */
export function audienceText(say: Say, lang: "en" | "ar", a: Audience,
  people: ReturnType<typeof peopleNow>): string {
  if (a.kind === "all") return say("audAll");
  const c = choicesOf(people, a.kind).find((x) => x.value === a.value);
  return say(KIND_WORD[a.kind], { name: c === undefined ? a.value
    : c[lang] });
}

export function useAudienceText(): (a: Audience) => string {
  const { data } = useDemo();
  const { lang, say } = useSay();
  return (a) => audienceText(say, lang, a, peopleNow(data));
}

/** Two linked selects: the kind, then which department, place or role. */
export function AudiencePicker(p: { id: string; value: Audience;
  disabled: boolean; onChange(a: Audience): void }) {
  const { data } = useDemo();
  const { lang, say } = useSay();
  const kind = p.value.kind;
  const options = choicesOf(peopleNow(data), kind);
  return (
    <div className={s.form}>
      <div className={s.field}>
        <label className={s.label} htmlFor={`${p.id}-kind`}>
          {say("fAudience")}</label>
        <select id={`${p.id}-kind`} className={s.input}
          value={kind} disabled={p.disabled}
          onChange={(e) => p.onChange({ kind: e.target.value as
            AudienceKind, value: "" })}>
          {KINDS.map((k) => (
            <option key={k} value={k}>
              {say(KIND_PICK[k])}</option>))}
        </select>
      </div>
      {kind !== "all" && (
        <div className={s.field}>
          <label className={s.label} htmlFor={`${p.id}-value`}>
            {say("fAudValue")}</label>
          <select id={`${p.id}-value`} className={s.input}
            value={p.value.value} disabled={p.disabled}
            onChange={(e) => p.onChange({ kind,
              value: e.target.value })}>
            <option value="">{say("chooseOne")}</option>
            {options.map((c) => (
              <option key={c.value} value={c.value}>{c[lang]}</option>))}
          </select>
        </div>)}
    </div>
  );
}

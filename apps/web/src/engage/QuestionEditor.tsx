import b from "../ui/button.module.css";
import { Card } from "../ui/kit";
import { QUESTION_KINDS, type Question, type QuestionKind } from "./types";
import type { Say } from "./words";
import s from "./engage.module.css";

/**
 * One question in the builder: its kind, its wording and, for a choice,
 * its options (one a line). Move up, move down and remove are buttons
 * named for the question, so a screen reader hears which.
 */
export function QuestionEditor(p: { n: number; q: Question; last: boolean;
  say: Say; onChange(q: Question): void; onMove(by: -1 | 1): void;
  onRemove(): void }) {
  const { q, say, n } = p;
  const choice = q.kind === "single" || q.kind === "multi";
  return (
    <Card as="li" pad="md" container className={s.card}>
      <div className={s.row}>
        <label className={s.field}>
          <span>{say("bd.kind", { n })}</span>
          <select className={s.input} value={q.kind} onChange={(e) =>
            p.onChange({ ...q, kind: e.target.value as QuestionKind })}>
            {QUESTION_KINDS.map((k) => (
              <option key={k} value={k}>{say(`kind.${k}`)}</option>))}
          </select>
        </label>
        <label className={s.field} style={{ flex: 1 }}>
          <span>{say("bd.wording", { n })}</span>
          <input className={s.input} value={q.text} onChange={(e) =>
            p.onChange({ ...q, text: e.target.value })} />
        </label>
      </div>
      {choice && (
        <label className={s.field}>
          <span>{say("bd.options", { n })}</span>
          <textarea className={s.input} rows={3}
            value={q.options.join("\n")} onChange={(e) =>
              p.onChange({ ...q, options: e.target.value.split("\n") })} />
        </label>)}
      <div className={s.actions}>
        <button type="button" className={`${b.btn} ${b.secondary}`}
          disabled={n === 1} onClick={() => p.onMove(-1)}>
          {say("bd.up", { n })}</button>
        <button type="button" className={`${b.btn} ${b.secondary}`}
          disabled={p.last} onClick={() => p.onMove(1)}>
          {say("bd.down", { n })}</button>
        <button type="button" className={`${b.btn} ${b.danger}`}
          onClick={p.onRemove}>{say("bd.remove", { n })}</button>
      </div>
    </Card>
  );
}

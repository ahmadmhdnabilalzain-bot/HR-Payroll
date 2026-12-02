import { useState, type FormEvent } from "react";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { useLocale } from "../i18n/LocaleProvider";
import type { CandView } from "../recruiting/log";
import b from "../ui/button.module.css";
import { Card, SectionHeader } from "../ui/kit";
import { useToast } from "../ui/Toast";
import { tagsOn, tagRights } from "./access";
import { ChangeRows } from "./ChangeRows";
import ct from "./candtags.module.css";
import { tagsOf, type TagEntry } from "./entries";
import { cleanTag, tagProblem, type TagProblem } from "./rules";
import { sayIn, type WordKey } from "./words";

const ERR: Record<TagProblem, WordKey> = { length: "err.length",
  duplicate: "err.duplicate", max: "err.max" };

/**
 * The tag section of a candidate's profile. Shown only while the switch
 * is on and the viewer may open the candidate. HR adds and removes; the
 * others read the tags and the log of changes.
 */
export function CandTagSection(p: { c: CandView }) {
  const { data, state, dispatch } = useDemo();
  const { lang } = useLocale();
  const say = sayIn(lang);
  const toast = useToast();
  const [draft, setDraft] = useState("");
  if (!tagsOn(state)) return null;
  const r = tagRights(data, state, p.c);
  if (!r.see) return null;
  const who = { by: personFor(data, state.role), role: state.role,
    at: data.hiring.asOf };
  const tags = tagsOf(state.candTagLog, p.c.id);
  const problem = draft.trim() === "" ? null : tagProblem(draft, tags);
  const undo = (id: number): void => dispatch({ type: "candtag-undo", id,
    st: who });
  const add = (e: FormEvent): void => {
    e.preventDefault();
    if (draft.trim() === "" || problem !== null) return;
    const id = state.nextCandTag;
    dispatch({ type: "candtag-add", candId: p.c.id, tag: draft, st: who });
    toast.show(say("toast.added", { tag: cleanTag(draft) }), () => undo(id));
    setDraft("");
  };
  const remove = (tag: string): void => {
    const id = state.nextCandTag;
    dispatch({ type: "candtag-remove", candId: p.c.id, tag, st: who });
    toast.show(say("toast.removed", { tag }), () => undo(id));
  };
  const mine: TagEntry[] = state.candTagLog.filter((e) => "candId" in e &&
    e.candId === p.c.id);
  return (
    <Card as="section" variant="flat" container labelledBy="ct-panel">
      <div className={ct.body}>
        <SectionHeader level={3} id="ct-panel" title={say("panel.title")} />
        {tags.length === 0 ? <p className={ct.quiet}>{say("panel.none")}</p>
          : (
          <ul className={ct.list} aria-label={say("panel.title")}>
            {tags.map((tag) => (
              <li key={tag} className={ct.item}>
                <span className={ct.itemText}>{tag}</span>
                {r.edit && (
                  <span className={ct.itemActions}>
                    <button type="button" className={`${b.btn} ${b.quiet}`}
                      aria-label={say("panel.removeAria", { tag })}
                      onClick={() => remove(tag)}>{say(
                      "panel.remove")}</button>
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}
        {r.edit ? (
          <form className={ct.addForm} onSubmit={add}>
            <label className={ct.field}>{say("panel.add")}
              <input value={draft} autoComplete="off"
                aria-describedby="ct-help" onChange={(e) => setDraft(
                  e.target.value)} /></label>
            <button type="submit" className={`${b.btn} ${b.secondary}`}
              disabled={draft.trim() === "" || problem !== null}>{say(
              "panel.addButton")}</button>
            <p id="ct-help" className={`${ct.help} ${problem === null
              ? ct.quiet : ct.warn}`}>
              {problem === null ? say("panel.help") : say(ERR[problem])}</p>
          </form>
        ) : <p className={ct.quiet}>{say("panel.readOnly")}</p>}
        <p className={ct.quiet}>{say("changes.tags")}</p>
        <ChangeRows log={state.candTagLog} entries={mine} who={who}
          canUndo={r.edit} onUndo={undo} />
      </div>
    </Card>
  );
}

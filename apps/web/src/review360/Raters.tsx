import { useState } from "react";
import { Card, SectionHeader } from "../ui/kit";
import b from "../ui/button.module.css";
import { mayRun, maySuggest } from "./access";
import type { CycleView360, RaterGroup, SubjectView } from "./model";
import { GROUPS } from "./model";
import { groupWord, use360, useDo360 } from "./store";
import { useW } from "./words";
import s from "./review360.module.css";

/** The group a candidate most likely belongs to for the subject. */
export function guessGroup(isReport: boolean, sameManager: boolean)
  : RaterGroup {
  return isReport ? "report" : sameManager ? "peer" : "other";
}

/**
 * Who gives feedback on one person. The manager and HR choose and
 * confirm; the person may only suggest (and sees only their own
 * suggestions). The names of raters never reach the person or the
 * result page.
 */
export function Raters(p: { c: CycleView360; v: SubjectView;
  choose: boolean }) {
  const { w, f } = useW();
  const { d, viewer, name } = use360();
  const run = useDo360();
  const { c, v } = p;
  const [who, setWho] = useState("");
  const [group, setGroup] = useState<RaterGroup>("peer");
  const suggest = maySuggest(viewer, v.subjectId);
  const open = c.state === "open";
  const taken = new Set([v.subjectId, v.managerId, ...v.raters.map(
    (r) => r.raterId)]);
  const options = d.people.people().filter((x) => x.leftOn === null &&
    !taken.has(x.id));
  const shown = p.choose ? v.raters
    : v.raters.filter((r) => r.suggestedBy === viewer.me);
  const pick = (id: string): void => {
    const mgr = (x: string): string | null => viewer.chainOf(x)[0] ?? null;
    setWho(id);
    setGroup(id === "" ? "peer" : guessGroup(mgr(id) === v.subjectId,
      mgr(id) !== null && mgr(id) === v.managerId));
  };
  const add = (): void => {
    if (who === "") return;
    run({ kind: p.choose ? "pick" : "suggest", cycleId: c.id,
      subjectId: v.subjectId, raterId: who, group },
    f(p.choose ? "added" : "suggestedToast", { name: name(who) }));
    setWho("");
  };
  const frozen = v.answers.length > 0;
  const seeStatus = mayRun(viewer);
  const done = (id: string): boolean => v.answers.some((a) =>
    a.raterId === id);
  return (
    <Card as="section" labelledBy="r3r-h" pad="md" className={s.block}>
      <SectionHeader level={2} id="r3r-h" title={p.choose ? w.ratersHead
        : w.suggestHead} />
      {suggest && !p.choose && <p className={s.muted}>{w.suggestNote}</p>}
      <Card container pad="none" variant="flat">
      <ul className={s.rows}>
        {p.choose && v.managerId !== null && (
          <li className={s.row}>
            <span className={s.rowMain}>{name(v.managerId)}
              <small>{w.managerRow}</small></span>
            {seeStatus && <span>{done(v.managerId) ? w.answered
              : w.waiting}</span>}
          </li>)}
        {shown.map((r) => (
          <li key={r.raterId} className={s.row}>
            <span className={s.rowMain}>{name(r.raterId)}
              <small>{groupWord(w, r.group, true)}. {r.confirmed
                ? w.confirmed : w.suggested}{r.suggestedBy !== null &&
                r.suggestedBy === viewer.me && !p.choose
                ? `. ${w.youSuggested}` : ""}</small></span>
            <span className={s.actions}>
              {p.choose && seeStatus && r.confirmed && <span>{done(r.raterId)
                ? w.answered : w.waiting}</span>}
              {p.choose && !r.confirmed && (
                <button type="button" className={`${b.btn} ${b.secondary}`}
                  aria-label={`${w.confirmBtn}: ${name(r.raterId)}`}
                  onClick={() => run({ kind: "confirm", cycleId: c.id,
                    subjectId: v.subjectId, raterId: r.raterId },
                  f("confirmedToast", { name: name(r.raterId) }))}>
                  {w.confirmBtn}</button>)}
              {p.choose && open && !frozen && (
                <button type="button" className={`${b.btn} ${b.quiet}`}
                  aria-label={`${w.removeBtn}: ${name(r.raterId)}`}
                  onClick={() => run({ kind: "drop", cycleId: c.id,
                    subjectId: v.subjectId, raterId: r.raterId },
                  f("removed", { name: name(r.raterId) }))}>
                  {w.removeBtn}</button>)}
            </span>
          </li>))}
        {shown.length === 0 && v.managerId === null &&
          <li className={s.row}>{w.noRaters}</li>}
      </ul>
      </Card>
      {open && (p.choose || suggest) && (
        <form className={s.block} onSubmit={(e) => {
          e.preventDefault();
          add();
        }}>
          {p.choose && <h3 className={s.h2}>{w.addHead}</h3>}
          <div className={s.field}>
            <label htmlFor="r3-who">{w.person}</label>
            <select id="r3-who" value={who}
              onChange={(e) => pick(e.target.value)}>
              <option value="">{w.choose}</option>
              {options.map((x) => (
                <option key={x.id} value={x.id}>{name(x.id)}</option>))}
            </select>
          </div>
          <div className={s.field}>
            <label htmlFor="r3-grp">{w.group}</label>
            <select id="r3-grp" value={group}
              onChange={(e) => setGroup(e.target.value as RaterGroup)}>
              {GROUPS.filter((g) => g !== "manager").map((g) => (
                <option key={g} value={g}>{groupWord(w, g, true)}</option>
              ))}
            </select>
          </div>
          <div>
            <button type="submit" className={`${b.btn} ${b.secondary}`}
              disabled={who === ""}>{p.choose ? w.addBtn
                : w.suggestBtn}</button>
          </div>
        </form>)}
    </Card>
  );
}

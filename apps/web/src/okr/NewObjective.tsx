import { useMemo, useState } from "react";
import type { OkrLevel } from "../demo/data/okr-types";
import { nextObjectiveId } from "../demo/okr-state";
import { navigate } from "../demo/route";
import { useDemo } from "../demo/state";
import b from "../ui/button.module.css";
import { useMaskText } from "../ui/mask";
import { PageHead } from "../ui/templates";
import { canPlanFor } from "./access";
import { useOkrDo } from "./actions";
import { draftKrs, suggestParents } from "./draft";
import { fmtValue } from "./fmt";
import { NotAvailable } from "./NotAvailable";
import { LEVEL_WORD, okrHref } from "./parts";
import { defaultCycle, openCycles } from "./select";
import { useOkr } from "./store";
import s from "./okr.module.css";

/**
 * `#/okr/new`: a new objective, drafted. The key results offered come
 * from the person's role profile and what they left unfinished last
 * cycle, each with where it came from; the person ticks the ones to
 * keep. The parent is suggested from the org chart. Nothing is saved
 * until "Create the objective".
 */
export function NewObjective(p: { cycleId?: string | undefined }) {
  const { view, viewer, d } = useOkr();
  const { state } = useDemo();
  const run = useOkrDo();
  const mask = useMaskText();
  const open = openCycles(view);
  const [cycleId, setCycleId] = useState(open.some((c) => c.id ===
    p.cycleId) ? p.cycleId! : defaultCycle(view).id);
  const [owner, setOwner] = useState(viewer.me);
  const [level, setLevel] = useState<OkrLevel>("personal");
  const [title, setTitle] = useState("");
  const [why, setWhy] = useState("");
  const [parent, setParent] = useState<string | null | undefined>(
    undefined);
  const [off, setOff] = useState<Set<string>>(new Set());
  const cycle = view.cycle(cycleId)!;
  const people = d.people.people().filter((x) => x.status !== "left" &&
    canPlanFor(viewer, level, x.id));
  const person = d.people.person(owner);
  const drafts = useMemo(() => draftKrs(d, view, owner, cycle),
    [d, view, owner, cycle]);
  const sample = { level, ownerId: owner, id: "", cycleId,
    departmentId: person?.departmentId ?? "", theme: "efficiency" as const };
  const suggested = suggestParents(d, view, sample);
  const chosen = parent === undefined ? suggested[0]?.id ?? null : parent;
  const kept = drafts.filter((x) => !off.has(x.key));
  const name = title.trim() === "" ? `Meet my ${cycle.label} targets`
    : title.trim();
  if (viewer.readOnly || person === null) return <NotAvailable />;
  const create = (): void => {
    const id = nextObjectiveId(state);
    run({ kind: "objective", auto: true, draft: { cycleId, level,
      title: name, why: why.trim() === "" ? "Drafted from the role " +
        "profile and the last cycle." : why.trim(), ownerId: owner,
      departmentId: person.departmentId, parentId: chosen,
      contributors: [], theme: "efficiency",
      krs: kept.map((x) => x.draft) } }, "Objective created.");
    navigate("okr", "objective", id);
  };
  return (
    <section className={s.page} aria-labelledby="new-h">
      <PageHead id="new-h" title="New objective"
        lede="Drafted from the role profile and the last cycle. Tick what
          to keep; it takes a minute."
        back={{ label: "Objectives", href: okrHref() }} />
      <form className={s.form} aria-label="New objective"
        onSubmit={(e) => { e.preventDefault();
          if (kept.length > 0) create(); }}>
        <div className={s.row}>
          <label className={s.field}><span>Cycle</span>
            <select className={s.input} value={cycleId}
              onChange={(e) => { setCycleId(e.target.value);
                setParent(undefined); setOff(new Set()); }}>
              {open.map((c) => <option key={c.id} value={c.id}>{c.label}
              </option>)}
            </select></label>
          <label className={s.field}><span>Level</span>
            <select className={s.input} value={level}
              onChange={(e) => { setLevel(e.target.value as OkrLevel);
                setParent(undefined); }}>
              {(["personal", "department", "company"] as const)
                .filter((l) => l === "personal" || (l === "department" &&
                  viewer.role !== "employee" && viewer.role !== "it") ||
                  (l === "company" && viewer.role === "gm"))
                .map((l) => <option key={l} value={l}>{LEVEL_WORD[l]}
                </option>)}
            </select></label>
          <label className={s.field}><span>Owner</span>
            <select className={s.input} value={owner}
              onChange={(e) => { setOwner(e.target.value);
                setParent(undefined); setOff(new Set()); }}>
              {people.map((x) => <option key={x.id} value={x.id}>
                {x.name.en}</option>)}
            </select></label>
        </div>
        <label className={s.field}><span>Objective, in words</span>
          <input className={s.input} value={title} placeholder={name}
            onChange={(e) => setTitle(e.target.value)} /></label>
        <label className={s.field}><span>Why it matters (optional)</span>
          <input className={s.input} value={why}
            onChange={(e) => setWhy(e.target.value)} /></label>
        {level !== "company" && (
          <label className={s.field}>
            <span>Lines up under (suggested from the org chart)</span>
            <select className={s.input} value={chosen ?? ""}
              onChange={(e) => setParent(e.target.value === "" ? null
                : e.target.value)}>
              <option value="">Nothing yet</option>
              {suggested.map((x) => <option key={x.id} value={x.id}>
                {x.title}</option>)}
            </select></label>)}
        <fieldset className={s.choices} aria-label="Drafted key results">
          <legend className={s.h2}>Key results, drafted</legend>
          {drafts.length === 0 && <p className={s.muted}>Nothing to draft
            for this person. Add key results on the objective after you
            create it.</p>}
          {drafts.map((x) => (
            <label key={x.key} className={s.draft}>
              <span className={s.row}>
                <input type="checkbox" checked={!off.has(x.key)}
                  onChange={() => setOff((o) => {
                    const n = new Set(o);
                    if (n.has(x.key)) n.delete(x.key); else n.add(x.key);
                    return n;
                  })} />
                <strong>{mask(x.draft.title)}</strong></span>
              <span className={s.meta}>
                {mask(`${fmtValue(x.draft.unit, x.draft.start)} to ${
                  fmtValue(x.draft.unit, x.draft.target)}`)}.{" "}
                {x.draft.basis}</span>
            </label>))}
        </fieldset>
        <div className={s.row}>
          <button type="submit" className={`${b.btn} ${b.primary}`}
            disabled={kept.length === 0}>Create the objective</button>
          <a className={`${b.btn} ${b.quiet}`} href={okrHref()}>Cancel</a>
        </div>
      </form>
    </section>
  );
}

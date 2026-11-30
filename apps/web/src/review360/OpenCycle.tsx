import { useState } from "react";
import { cycleViews } from "../people/appraisal/model";
import b from "../ui/button.module.css";
import { Sheet } from "../ui/templates";
import { MIN_FLOOR } from "./model";
import { reviewHref, use360, useDo360 } from "./store";
import { nextCycleId } from "./state";
import { fill, useW } from "./words";
import s from "./review360.module.css";

/** HR opens a 360 cycle: a name, the appraisal cycle it feeds, the
 * smallest group shown on its own and the people to be reviewed. */
export function OpenCycle(p: { open: boolean; onClose(): void }) {
  const { w, f } = useW();
  const { d, s: st, name } = use360();
  const run = useDo360();
  const appr = cycleViews(d, st).filter((c) => !c.closed &&
    c.stage !== "draft");
  const [linked, setLinked] = useState(appr[0]?.spec.id ?? "");
  const [given, setGiven] = useState<string | null>(null);
  const [min, setMin] = useState(MIN_FLOOR);
  const [picked, setPicked] = useState<string[]>([]);
  const cycle = appr.find((c) => c.spec.id === linked);
  const title = given ?? fill(w.cycleNameDefault,
    { cycle: cycle?.spec.name ?? "" });
  const people = d.people.people().filter((x) => x.leftOn === null);
  const toggle = (id: string): void => setPicked((l) => l.includes(id)
    ? l.filter((x) => x !== id) : [...l, id]);
  const save = (): void => {
    if (picked.length === 0 || cycle === undefined) return;
    const cycleId = nextCycleId(st);
    run({ kind: "open", cycleId, name: title,
      appraisalCycleId: cycle.spec.id, minRaters: min,
      subjectIds: picked }, f("opened", { name: title }));
    p.onClose();
    location.hash = reviewHref("cycle", cycleId);
  };
  return (
    <Sheet open={p.open} onClose={p.onClose} title={w.openCycle}>
      <form className={s.block} onSubmit={(e) => {
        e.preventDefault();
        save();
      }}>
        <div className={s.field}>
          <label htmlFor="r3-name">{w.cycleName}</label>
          <input id="r3-name" type="text" value={title}
            onChange={(e) => setGiven(e.target.value)} />
        </div>
        <div className={s.field}>
          <label htmlFor="r3-link">{w.linkedTo}</label>
          <select id="r3-link" value={linked}
            onChange={(e) => setLinked(e.target.value)}>
            {appr.map((c) => (
              <option key={c.spec.id} value={c.spec.id}>
                {c.spec.name}</option>))}
          </select>
        </div>
        <div className={s.field}>
          <label htmlFor="r3-min">{w.minLabel}</label>
          <select id="r3-min" value={min}
            onChange={(e) => setMin(Number(e.target.value))}>
            {[3, 4, 5].map((n) => (
              <option key={n} value={n}>{f("minOption", { n })}</option>))}
          </select>
          <span className={s.muted}>{w.minHelp}</span>
        </div>
        <fieldset className={s.field}>
          <legend className="label">{w.pickPeople}</legend>
          <ul className={s.checks}>
            {people.map((x) => (
              <li key={x.id}>
                <label>
                  <input type="checkbox" checked={picked.includes(x.id)}
                    onChange={() => toggle(x.id)} />
                  {name(x.id)}
                </label>
              </li>))}
          </ul>
        </fieldset>
        {picked.length === 0 && <p className={s.muted}>{w.pickNone}</p>}
        <button type="submit" className={`${b.btn} ${b.primary}`}
          disabled={picked.length === 0 || cycle === undefined}>
          {w.openSave}</button>
      </form>
    </Sheet>
  );
}

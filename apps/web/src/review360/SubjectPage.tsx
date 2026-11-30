import { Outside } from "../shell/Outside";
import b from "../ui/button.module.css";
import { PageHead } from "../ui/templates";
import { mayRun, maySeeRaters, maySeeResult, maySuggest, mayChoose }
  from "./access";
import { Raters } from "./Raters";
import { ResultView } from "./ResultView";
import { reviewHref, use360, useDo360 } from "./store";
import { subjectOf } from "./view";
import { useW } from "./words";
import s from "./review360.module.css";

/**
 * `#/review360/subject/<cycle>/<person>`: one person's 360. Who gives
 * feedback (chosen by the manager and HR, suggested by the person) and
 * the result with its anonymity rules. HR releases the result to the
 * person once the collection is closed.
 */
export function SubjectPage(p: { cycleId: string; personId: string }) {
  const { w, f } = useW();
  const { cycles, viewer, name } = use360();
  const run = useDo360();
  const c = cycles.find((x) => x.id === p.cycleId);
  const v = subjectOf(cycles, p.cycleId, p.personId);
  if (c === undefined || v === undefined) return <Outside />;
  const mine = viewer.me === v.subjectId;
  const raters = maySeeRaters(viewer, v.subjectId) ||
    maySuggest(viewer, v.subjectId);
  const result = maySeeResult(viewer, v.subjectId, v.released);
  if (!raters && !result && !mine) return <Outside />;
  const who = name(v.subjectId);
  const may = mayRun(viewer) && !v.released && c.state === "closed";
  return (
    <section className={s.page} aria-labelledby="r3s-h">
      <PageHead id="r3s-h" title={who}
        back={mine ? undefined : { label: c.name,
          href: reviewHref("cycle", c.id) }}
        lede={c.name}
        actions={mayRun(viewer) && !v.released ? (
          <button type="button" className={`${b.btn} ${b.primary}`}
            disabled={!may} onClick={() => run({ kind: "release",
              cycleId: c.id, subjectId: v.subjectId },
            f("releasedToast", { name: who }))}>
            {f("release", { name: who })}</button>) : undefined} />
      {mayRun(viewer) && !v.released && c.state === "open" &&
        <p className={s.muted}>{w.releaseWait}</p>}
      {mayRun(viewer) && v.released && <p className={s.muted}>
        {w.releasedNote}</p>}
      {raters && <Raters c={c} v={v}
        choose={!mine && mayChoose(viewer, v.subjectId)} />}
      {result ? <ResultView c={c} v={v} />
        : <p className={s.muted}>{w.notReleased2}</p>}
    </section>
  );
}

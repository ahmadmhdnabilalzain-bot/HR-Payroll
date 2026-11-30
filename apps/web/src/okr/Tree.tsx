import { PageHead } from "../ui/templates";
import { CycleBar } from "./bits";
import type { Obj } from "./model";
import { LEVEL_WORD, objHref, okrHref, StatusMark, useName } from "./parts";
import { pctText, shortDay } from "./fmt";
import { useOkr } from "./store";
import s from "./okr.module.css";
import { theEmployer } from "../tenant/say";

/**
 * `#/okr/tree`: the alignment tree. Company objectives at the top, the
 * department and personal objectives lined up under them, each with
 * what it measures itself and what the work under it adds up to (by
 * weight). Only what the viewer may open is listed.
 */
export function Tree(p: { cycleId?: string | undefined }) {
  const { view } = useOkr();
  const roots = view.objs.filter((o) => o.level === "company" &&
    (p.cycleId === undefined || o.cycleId === p.cycleId ||
      view.kids(o.id).length > 0));
  return (
    <section className={s.page} aria-labelledby="tree-h">
      <PageHead id="tree-h"
        state={{ word: `As at ${shortDay(view.asOf)}` }} title="Alignment tree"
        lede={`How ${theEmployer()}'s objectives become each department's ` +
          "and each person's. The first figure is the objective's own " +
          "key results; the second is what the work lined up under it " +
          "adds up to."}
        back={{ label: "Objectives", href: okrHref() }} />
      {p.cycleId !== undefined && <CycleBar current={p.cycleId}
        to={(id) => okrHref("tree", id)} />}
      <ul className={s.tree}>
        {roots.map((o) => <Node key={o.id} o={o} depth={0} />)}
      </ul>
      {roots.length === 0 && <p className={s.muted}>No objective to
        show.</p>}
    </section>
  );
}

function Node(p: { o: Obj; depth: number }) {
  const { view } = useOkr();
  const name = useName();
  const kids = p.depth > 6 ? [] : view.kids(p.o.id);
  const o = p.o;
  return (
    <li className={s.node}>
      <div className={s.nodeRow}>
        <a href={objHref(o.id)}>{o.title}</a>
        <StatusMark status={o.status} />
        <span className={s.meta}>{LEVEL_WORD[o.level]}, {name(o.ownerId)}
          , {view.cycle(o.cycleId)?.label}</span>
        <span className={`${s.meta} tabular`}>Own {pctText(o.progress)}
          {kids.length > 0 && `, aligned ${pctText(o.rolled)}`}</span>
      </div>
      {kids.length > 0 && (
        <ul>
          {kids.map((k) => <Node key={k.id} o={k} depth={p.depth + 1} />)}
        </ul>)}
    </li>
  );
}

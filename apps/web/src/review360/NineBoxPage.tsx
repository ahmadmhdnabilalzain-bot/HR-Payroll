import { Outside } from "../shell/Outside";
import { cycleViews } from "../people/appraisal/model";
import { PageHead } from "../ui/templates";
import { mayOpenGrid } from "./access";
import { NineBoxTab } from "./NineBoxTab";
import { reviewHref, use360 } from "./store";
import { useW } from "./words";
import s from "./review360.module.css";

/** `#/review360/ninebox/<appraisal cycle>`: the grid for managers (and
 * a way in for HR and the General manager). */
export function NineBoxPage(p: { apprCycleId: string }) {
  const { w } = useW();
  const { d, s: st, viewer } = use360();
  const c = cycleViews(d, st).find((x) => x.spec.id === p.apprCycleId);
  if (c === undefined || !mayOpenGrid(viewer)) return <Outside />;
  return (
    <section className={s.page} aria-labelledby="r3n-h">
      <PageHead id="r3n-h" title={w.nineTitle} lede={c.spec.name}
        back={{ label: w.backCycles, href: reviewHref() }} />
      <NineBoxTab apprCycleId={c.spec.id} />
    </section>
  );
}

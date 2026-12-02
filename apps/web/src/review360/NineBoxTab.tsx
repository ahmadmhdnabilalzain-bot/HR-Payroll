import { formatDate } from "../i18n/format";
import { cycleViews, reviewViews } from "../people/appraisal/model";
import { Card, SectionHeader } from "../ui/kit";
import b from "../ui/button.module.css";
import { Empty } from "../ui/templates";
import {
  maySignOff,
  mayNineBox,
  mayPlace,
} from "./access";
import { type Level } from "./model";
import { gridOf, levelOfRating } from "./ninebox";
import { boxWord, levelWord, NineGrid } from "./NineGrid";
import { PlaceRow } from "./PlaceRow";
import { use360, useDo360 } from "./store";
import { useW } from "./words";
import s from "./review360.module.css";

/**
 * The nine-box for one appraisal cycle, inside calibration (the
 * "Nine-box" tab) and at `#/review360/ninebox/<cycle>` for managers.
 * HR and the General manager see everyone in the cycle, a manager
 * their own team; an employee never gets here. Placements are drafts
 * until HR or the General manager signs the grid off; a change after
 * that needs a reason. Every placement is an audit entry.
 */
export function NineBoxTab(p: { apprCycleId: string }) {
  const { w, f, lang } = useW();
  const { d, s: st, viewer, name } = use360();
  const run = useDo360();
  const rows = reviewViews(d, st, p.apprCycleId).filter((r) =>
    mayNineBox(viewer, r.employeeId));
  const grid = gridOf(st.r360Log, p.apprCycleId);
  const signed = grid.signed !== null;
  const seen = new Set(rows.map((r) => r.employeeId));
  const known = cycleViews(d, st).some((c) => c.spec.id === p.apprCycleId);
  const loose = rows.filter((r) => !grid.placements.some((x) =>
    x.personId === r.employeeId));
  const now = (id: string) => grid.placements.find((x) =>
    x.personId === id);
  const place = (id: string, perf: Level, pot: Level, reason: string)
    : void => {
    run({ kind: "box", apprCycleId: p.apprCycleId, personId: id, perf,
      pot, reason }, f("placed", { name: name(id),
      box: boxWord(w, pot, perf) }));
  };
  const hint = (rating: number | null): string => rating === null
    ? w.noRating : `${f("ratingHint", { n: rating })}${(() => {
      const l = levelOfRating(rating);
      return l === null ? "" : `. ${w.axisPerf}: ${levelWord(w, l)}`;
    })()}`;
  return (
    <Card pad="md" className={s.block}>
      <p className={s.muted}>{w.nineLede}</p>
      {viewer.role === "manager" && <p className={s.muted}>
        {w.teamOnly}</p>}
      <p>{grid.signed === null ? w.draft : f("signedBy", {
        name: name(grid.signed.by), date: formatDate(grid.signed.on,
          lang) })}</p>
      {signed && <p className={s.muted}>{w.lockedNote}</p>}
      <SectionHeader level={2} title={w.gridHead} />
      <NineGrid g={grid} w={w} nameOf={name}
        visible={(id) => seen.has(id)} />
      <SectionHeader level={2} title={w.placeHead} />
      <p className={s.muted}>{f("notPlaced", { n: loose.length })}</p>
      <Card container pad="none" variant="flat">
      <ul className={s.rows}>
        {rows.map((r) => (
          <PlaceRow key={`${r.employeeId}${String(now(r.employeeId)?.perf)}${
            String(now(r.employeeId)?.pot)}`} w={w}
            name={r.name} hint={hint(r.finalRating)} signed={signed}
            now={now(r.employeeId)}
            may={known && mayPlace(viewer, r.employeeId, signed)}
            onSave={(perf, pot, reason) => place(r.employeeId, perf, pot,
              reason)} />))}
      </ul>
      </Card>
      {maySignOff(viewer) && !signed && (
        <div>
          <button type="button" className={`${b.btn} ${b.primary}`}
            onClick={() => run({ kind: "boxsign",
              apprCycleId: p.apprCycleId }, w.signedToast)}>
            {w.signOff}</button>
        </div>)}
      {!maySignOff(viewer) && !signed && <p className={s.muted}>
        {w.managerSignNote}</p>}
      <SectionHeader level={2} title={w.history} />
      <Card container pad="none" variant="flat">
      <ul className={s.rows}>
        {grid.history.filter((x) => seen.has(x.personId)).map((x, i) => (
          <li key={i} className={s.row}>
            <span className={s.rowMain}>{f("historyLine", {
              name: name(x.personId), box: boxWord(w, x.pot, x.perf),
              by: name(x.by), date: formatDate(x.on, lang) })}
              {(x.afterSignOff || x.reason !== "") && (
                <small>{x.afterSignOff ? `${w.afterSignOff}. ` : ""}{
                  x.reason === "" ? "" : f("reasonShown", { text:
                    x.reason })}</small>)}</span>
          </li>))}
        {grid.history.length === 0 && (
          <li className={s.row}>
            <Empty compact title={w.noHistory} /></li>)}
      </ul>
      </Card>
    </Card>
  );
}

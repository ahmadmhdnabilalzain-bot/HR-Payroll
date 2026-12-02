import { personFor } from "../demo/time-off";
import { useDemo } from "../demo/state";
import { Button } from "../ui/Button";
import { Card, SectionHeader } from "../ui/kit";
import { standardTemplate } from "./joiner";
import { dayOneRecord, progressOf } from "./model";
import { preEnabled } from "./state";
import { useW } from "./words";
import s from "./board.module.css";

/**
 * HR, on a joiner's record: creates the employee record once the joiner's
 * pack is complete. Shows nothing while the feature is off, when there is
 * no pack, or while the pack is still open.
 */
export function PreDayOne({ joinerId }: { joinerId: string }) {
  const w = useW();
  const { data, state, dispatch } = useDemo();
  const pack = state.prePacks.find((p) => p.joinerId === joinerId
    && !p.revoked);
  if (!preEnabled(state) || pack === undefined) return null;
  const tpl = standardTemplate();
  if (pack.dayOne !== null) {
    const done = pack.dayOne.record;
    return (
      <Card as="section" ariaLabel={w("dayOne")} pad="md" informational>
        <SectionHeader level={2} title={w("dayOne")} />
        <p className={s.muted}>{w("dayOneDone", { on: pack.dayOne.on })}</p>
        <p className={s.muted}>{w("daySummary", { name: done.legalName,
          start: done.employeeFrom,
          papers: Object.keys(done.documentIds).length,
          signs: done.signedDocIds.length })}</p>
        <p className={s.muted}>{w("why", { what: w("whyDayOne") })}</p>
      </Card>
    );
  }
  if (!progressOf(pack, tpl).complete) {
    return (
      <Card informational pad="md">
        <p className={s.muted}>{w("dayOneNotYet")}</p>
      </Card>
    );
  }
  const rec = dayOneRecord(pack, tpl);
  return (
    <Card as="section" ariaLabel={w("dayOne")} pad="md" container>
      <SectionHeader level={2} title={w("dayOne")} />
      <p className={s.muted}>{w("daySummary", { name: rec.legalName,
        start: rec.employeeFrom, papers: Object.keys(rec.documentIds).length,
        signs: rec.signedDocIds.length })}</p>
      <p className={s.muted}>{w("why", { what: w("whyDayOne") })}</p>
      <p className={s.muted}>{w("dayOneCopy")}</p>
      <div className={s.row}>
        <Button variant="primary" disabled={state.readOnly}
          onClick={() => dispatch({ type: "pre-dayone", id: pack.id,
            by: personFor(data, state.role), on: data.people.asOf,
            template: tpl })}>{w("dayOne")}</Button>
      </div>
    </Card>
  );
}

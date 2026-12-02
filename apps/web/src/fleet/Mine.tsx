import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { useLocale } from "../i18n/LocaleProvider";
import { itemHref } from "../item/href";
import { Money } from "../ui/Money";
import { Card, SectionHeader, StatusChip } from "../ui/kit";
import { Empty, PageFoot, PageHead } from "../ui/templates";
import { useWorld } from "./actions";
import { FINE_TEXT } from "./model";
import { visibleCharges, visibleFines } from "./see";
import { VehicleActions } from "./VehicleActions";
import { KIT, TONE, momentWord } from "./words";
import s from "./Fleet.module.css";

/**
 * `#/fleet/mine`: the viewer's own car (the one they hold now, with its
 * handover and the way to hand it in) and the fines and charges that fell
 * while THEY held a car. Never another driver's, even on the same car.
 */
export function Mine() {
  const { data, state } = useDemo();
  const { t: tr } = useLocale();
  const w = useWorld();
  const me = personFor(data, state.role);
  const car = data.fleet.carOf(w.assignments, me);
  const fines = visibleFines(data, state, w).filter((f) =>
    f.driverId === me);
  const charges = visibleCharges(data, state, w).filter((c) =>
    c.driverId === me);
  return (
    <div className={`${s.page} ${s.mineShell}`}>
      <PageHead title={tr("swFleetIt.mnTitle")}
        state={fines.length === 0 ? { word: tr("swW2C.fmNoFines") }
          : { word: tr("swW2C.fmFinesN", { count: fines.length }),
            tone: "warning" }}
        lede={car === null ? tr("swFleetIt.mnNoCar")
          : tr("swFleetIt.mnLede")} />
      {car !== null && (
        <Card as="section" labelledBy="mine-car" pad="md">
          <div className={s.form}>
            <SectionHeader level={2} id="mine-car"
              title={tr("swFleetIt.mnCarH")} />
            <p><a className={s.link} href={itemHref("vehicle",
              car.vehicleId)}>{tr("swFleetIt.mnOpenCar")}</a></p>
            <VehicleActions id={car.vehicleId} />
          </div>
        </Card>)}
      <Card as="section" labelledBy="mine-fines" pad="md">
        <div className={s.form}>
          <SectionHeader level={2} id="mine-fines"
            title={tr("swFleetIt.mnFinesH")} />
          {fines.length === 0 ? (
            <Empty compact title={tr("swW2C.fmEmptyT")}
              why={tr("swW2C.fmEmptyWhy")} />) : (
            <ul className={s.mine}>
              {fines.map((f) => (
                <li key={f.id} className={s.mineRow}>
                  <a className={s.link} href={itemHref("fine", f.id)}>
                    {f.fine.offence},{" "}{momentWord(f.fine.at)}</a>
                  <span className={s.meta}>
                    <Money value={f.fine.amount} size="sm" />
                    <StatusChip tone={KIT[TONE[f.status]]}>{FINE_TEXT[
                      f.status]}</StatusChip></span>
                </li>))}
            </ul>)}
        </div>
      </Card>
      <Card as="section" labelledBy="mine-charges" pad="md">
        <div className={s.form}>
          <SectionHeader level={2} id="mine-charges"
            title={tr("swFleetIt.mnChargesH")} />
          {charges.length === 0 ? (
            <p className={s.muted}>{tr("swFleetIt.mnNone")}</p>) : (
            <ul className={s.mine}>
              {charges.map((c) => (
                <li key={c.charge.id} className={s.mineRow}>
                  <span>{tr(c.charge.kind === "toll" ? "swFleetIt.mnToll" :
                    "swFleetIt.mnParking")},{" "}
                    {c.charge.operator}, {c.charge.place},{" "}
                    {momentWord(c.charge.at)}</span>
                  <Money value={c.charge.amount} size="sm" />
                </li>))}
            </ul>)}
        </div>
      </Card>
      <PageFoot />
    </div>
  );
}

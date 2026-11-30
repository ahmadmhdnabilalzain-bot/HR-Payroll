import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { itemHref } from "../item/href";
import { Money } from "../ui/Money";
import { Empty, PageFoot, PageHead, StatusPill } from "../ui/templates";
import { useWorld } from "./actions";
import { FINE_TEXT } from "./model";
import { visibleCharges, visibleFines } from "./see";
import { VehicleActions } from "./VehicleActions";
import { TONE, momentWord } from "./words";
import s from "../asks/asks.module.css";

/**
 * `#/fleet/mine`: the viewer's own car (the one they hold now, with its
 * handover and the way to hand it in) and the fines and charges that fell
 * while THEY held a car. Never another driver's, even on the same car.
 */
export function Mine() {
  const { data, state } = useDemo();
  const w = useWorld();
  const me = personFor(data, state.role);
  const car = data.fleet.carOf(w.assignments, me);
  const fines = visibleFines(data, state, w).filter((f) =>
    f.driverId === me);
  const charges = visibleCharges(data, state, w).filter((c) =>
    c.driverId === me);
  return (
    <div className={`${s.page} ${s.frame}`}>
      <PageHead title="My car and fines"
        state={fines.length === 0 ? { word: "No fines" }
          : { word: `${fines.length} ${fines.length === 1 ? "fine"
            : "fines"}`, tone: "warning" }}
        lede={car === null ? "You do not hold a company car now."
          : "Your company car, its handover and the fines and charges " +
            "that fell while you held it."} />
      {car !== null && (
        <section className={s.form} aria-labelledby="mine-car">
          <h2 id="mine-car" className={s.sectionTitle}>My car</h2>
          <p><a href={itemHref("vehicle", car.vehicleId)}>Open the car
            record</a></p>
          <VehicleActions id={car.vehicleId} />
        </section>)}
      <section className={s.form} aria-labelledby="mine-fines">
        <h2 id="mine-fines" className={s.sectionTitle}>My fines</h2>
        {fines.length === 0 ? (
          <Empty compact title="No traffic fines"
            why="None fell while you held a company car." />) : (
          <ul className={s.mine}>
            {fines.map((f) => (
              <li key={f.id} className={s.mineRow}>
                <a href={itemHref("fine", f.id)}>{f.fine.offence},{" "}
                  {momentWord(f.fine.at)}</a>
                <span><Money value={f.fine.amount} size="sm" />{" "}
                  <StatusPill tone={TONE[f.status]}>{FINE_TEXT[f.status]}
                  </StatusPill></span>
              </li>))}
          </ul>)}
      </section>
      <section className={s.form} aria-labelledby="mine-charges">
        <h2 id="mine-charges" className={s.sectionTitle}>
          Tolls and parking</h2>
        {charges.length === 0 ? <p className={s.muted}>None.</p> : (
          <ul className={s.mine}>
            {charges.map((c) => (
              <li key={c.charge.id} className={s.mineRow}>
                <span>{c.charge.kind === "toll" ? "Toll" : "Parking"},{" "}
                  {c.charge.operator}, {c.charge.place},{" "}
                  {momentWord(c.charge.at)}</span>
                <Money value={c.charge.amount} size="sm" />
              </li>))}
          </ul>)}
      </section>
      <PageFoot />
    </div>
  );
}

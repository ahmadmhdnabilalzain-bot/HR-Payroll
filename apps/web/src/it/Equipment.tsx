import { longDate } from "../asks/parts";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { useItActions } from "./actions";
import { assetsOf } from "./model";
import s from "../asks/asks.module.css";
import eq from "./equipment.module.css";

/** The profile's equipment section: "My equipment" on one's own. */
export function EquipmentSection(p: { employeeId: string;
  mine: boolean }) {
  const { t: tr } = useLocale();
  return (
    <section className={s.form} aria-labelledby="eq-head"
      data-profile-equipment="">
      <h2 id="eq-head" className={s.sectionTitle}>{tr(p.mine
        ? "swFleetIt.ieMine" : "swFleetIt.ieEquipment")}</h2>
      <Equipment employeeId={p.employeeId} />
    </section>
  );
}

/**
 * "My equipment": what a person holds, each with its asset tag, serial
 * and since when. An old laptop says so and offers a replacement that
 * is already filled in (nothing is ordered by that: it still needs the
 * sign-offs). `leaving` is the exit checklist's view: still held, to
 * be returned, with a button for IT to mark each one back.
 */
export function Equipment(p: { employeeId: string; leaving?: boolean }) {
  const { data, state } = useDemo();
  const { t: tr } = useLocale();
  const act = useItActions();
  const held = assetsOf(data, state, p.employeeId);
  const mine = state.role === "it";
  if (held.length === 0) {
    return <p className={s.muted}>{tr(p.leaving === true
      ? "swFleetIt.ieNoneLeaving" : "swFleetIt.ieNoneYet")}</p>;
  }
  return (
    <div className={s.form}>
      {p.leaving === true && (
        <p className={s.warn}>{tr("swFleetIt.ieStillHeld", {
          n: held.length })}</p>)}
      <ul className={s.mine} aria-label={tr("swFleetIt.ieHeldAria")}>
        {held.map((a) => (
          // Information: an asset has no record page of its own.
          <li key={a.tag} className={s.mineRow} data-static="">
            <span className={eq.main}>
              <span className={eq.text}>
                <span className={s.cardName}>{a.model.name}</span>
                <span className={s.muted}>{" "}· {tr("swFleetIt.ieLine", {
                  tag: a.tag, serial: a.serial,
                  date: longDate(a.since) })}</span>
              </span>
              {a.old && p.leaving !== true && (
                <span className={`${s.warn} ${eq.old}`}>{" "}{tr(
                  "swFleetIt.ieOld", { n: Math.floor(a.years) })}{" "}
                  <a href={hrefOf("me", "ask", "new", "tpl-it-replace",
                    a.tag)}>{tr("swFleetIt.ieAskReplace")}</a>
                </span>)}
            </span>
            {p.leaving === true && mine && (
              <button type="button" className={`${b.btn} ${b.secondary}`}
                aria-label={tr("swFleetIt.ieReturnedAria", {
                  tag: a.tag })}
                onClick={() => act.returnAsset(a.tag)}>
                {tr("swFleetIt.ieReturned")}</button>)}
          </li>))}
      </ul>
    </div>
  );
}

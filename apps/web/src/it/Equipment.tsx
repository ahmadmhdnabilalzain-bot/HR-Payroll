import { longDate } from "../asks/parts";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import b from "../ui/button.module.css";
import { useItActions } from "./actions";
import { assetsOf } from "./model";
import s from "../asks/asks.module.css";

/** The profile's equipment section: "My equipment" on one's own. */
export function EquipmentSection(p: { employeeId: string;
  mine: boolean }) {
  return (
    <section className={s.form} aria-labelledby="eq-head"
      data-profile-equipment="">
      <h2 id="eq-head" className={s.sectionTitle}>{p.mine
        ? "My equipment" : "Equipment"}</h2>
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
  const act = useItActions();
  const held = assetsOf(data, state, p.employeeId);
  const mine = state.role === "it";
  if (held.length === 0) {
    return <p className={s.muted}>{p.leaving === true
      ? "No equipment is still held. Nothing to take back."
      : "No equipment is assigned to you yet."}</p>;
  }
  return (
    <div className={s.form}>
      {p.leaving === true && (
        <p className={s.warn}>Still held: {held.length}. It comes back
          before the last working day.</p>)}
      <ul className={s.mine} aria-label="Equipment held">
        {held.map((a) => (
          // Information: an asset has no record page of its own.
          <li key={a.tag} className={s.mineRow} data-static="">
            <span>
              <span className={s.cardName}>{a.model.name}</span>
              <span className={s.muted}>{" "}· {a.tag}, serial{" "}
                {a.serial}, since {longDate(a.since)}</span>
              {a.old && p.leaving !== true && (
                <span className={s.warn}>{" "}Old: {Math.floor(a.years)}{" "}
                  years. <a href={hrefOf("me", "ask", "new",
                    "tpl-it-replace", a.tag)}>Ask for a replacement</a>
                </span>)}
            </span>
            {p.leaving === true && mine && (
              <button type="button" className={`${b.btn} ${b.secondary}`}
                aria-label={`Mark ${a.tag} returned`}
                onClick={() => act.returnAsset(a.tag)}>Returned</button>)}
          </li>))}
      </ul>
    </div>
  );
}
